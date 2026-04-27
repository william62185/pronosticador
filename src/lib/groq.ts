import Groq from "groq-sdk"
import type { MatchAnalysisInput, PredictionResult } from "@/types"

let _groq: Groq | null = null
function getGroq(): Groq {
  if (!_groq) _groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
  return _groq
}

function buildPrompt(data: MatchAnalysisInput): string {
  const homeForm = data.homeStats?.lastFive.join(" ") ?? "N/A"
  const awayForm = data.awayStats?.lastFive.join(" ") ?? "N/A"

  const h2hText = data.h2h.length
    ? data.h2h.map((m) => `${m.homeTeam} ${m.homeScore}-${m.awayScore} ${m.awayTeam}`).join(", ")
    : "Sin datos H2H"

  const oddsText = data.odds
    ? `1: ${data.odds.home ?? "N/A"} | X: ${data.odds.draw ?? "N/A"} | 2: ${data.odds.away ?? "N/A"} | Over2.5: ${data.odds.over25 ?? "N/A"}`
    : "Cuotas no disponibles"

  const h = data.homeStats
  const a = data.awayStats
  const hs = data.homeStanding
  const as_ = data.awayStanding

  const pp = data.poissonProbs
  const poissonText = pp
    ? `PROBABILIDADES BASE — MODELO DE POISSON (matemáticamente calibradas con media de liga y cuotas de mercado):
Goles esperados: ${data.homeTeam} λ=${pp.lambdaHome} | ${data.awayTeam} λ=${pp.lambdaAway}
Local gana: ${pp.homeWin}% | Empate: ${pp.draw}% | Visitante gana: ${pp.awayWin}%
Over 2.5: ${pp.over25}% | BTTS: ${pp.btts}%
RESTRICCIÓN OBLIGATORIA: homeWinProb, drawProb y awayWinProb del JSON final NO pueden desviarse más de ±8 puntos de estas probabilidades base. Si consideras necesario desviarte más, justifícalo explícitamente en "reasoning" con datos concretos (no intuición). Recuerda que los resultados individuales excepcionales no representan el rendimiento habitual.`
    : null

  const acc = data.accuracyContext
  const accuracyText = acc?.overall
    ? [
        `Global (últimos 30 días): ${acc.overall.rate}% de acierto sobre ${acc.overall.total} pronósticos evaluados`,
        `Calibración por nivel de confianza declarado:`,
        ...acc.byMarket.map((m) => `  - Cuando dije ${m.market}: acerté ${m.rate}% (${m.total} casos)`),
        acc.byLeague
          ? `Precisión en ${acc.byLeague.league} esta temporada: ${acc.byLeague.rate}% (${acc.byLeague.total} casos)`
          : "",
      ]
        .filter(Boolean)
        .join("\n")
    : null

  const standingText = (hs && as_)
    ? `${data.homeTeam}: ${hs.position}º (${hs.points}pts, DG${hs.goalDifference > 0 ? "+" : ""}${hs.goalDifference}, ${hs.played} PJ) | ${data.awayTeam}: ${as_.position}º (${as_.points}pts, DG${as_.goalDifference > 0 ? "+" : ""}${as_.goalDifference}, ${as_.played} PJ)`
    : "No disponible"

  const homeRecord = h
    ? `Casa: ${h.homeWins}V-${h.homeDraws}E-${h.homeLosses}D (${h.cleanSheetsHome} PC en casa)`
    : "N/A"
  const awayRecord = a
    ? `Fuera: ${a.awayWins}V-${a.awayDraws}E-${a.awayLosses}D (${a.cleanSheetsAway} PC fuera)`
    : "N/A"

  return `Eres un analista experto en apuestas deportivas de fútbol.
Analiza el siguiente partido y proporciona pronósticos precisos basados en todos los datos disponibles.

PARTIDO: ${data.homeTeam} vs ${data.awayTeam}
LIGA: ${data.league} | FECHA: ${data.matchDate}

${poissonText ? poissonText + "\n\n" : ""}CLASIFICACIÓN ACTUAL:
${standingText}

FORMA RECIENTE (últimos 5 partidos, más reciente al final):
Local: ${homeForm}
Visitante: ${awayForm}

RENDIMIENTO EN TEMPORADA:
${data.homeTeam} — Goles marcados casa/partido: ${h?.homeGoalsAvg ?? "N/A"} | Goles encajados casa/partido: ${h?.goalsAgainstHome ?? "N/A"} | Tarjetas/partido: ${h?.yellowsAvg?.toFixed(1) ?? "N/A"}
${data.homeTeam} — ${homeRecord}

${data.awayTeam} — Goles marcados fuera/partido: ${a?.awayGoalsAvg ?? "N/A"} | Goles encajados fuera/partido: ${a?.goalsAgainstAway ?? "N/A"} | Tarjetas/partido: ${a?.yellowsAvg?.toFixed(1) ?? "N/A"}
${data.awayTeam} — ${awayRecord}

${accuracyText ? `RENDIMIENTO HISTÓRICO DE ESTE MODELO:
${accuracyText}
Usa esto para calibrar el campo "confidence": si históricamente sobreestimas (dices ALTA pero aciertas poco), ajusta hacia MEDIA. Si eres fiable en ALTA, úsala cuando los datos realmente lo justifiquen. Cada partido es único — no uses este historial para descartar mercados, solo para calibrar tu nivel de confianza.

` : ""}HISTORIAL H2H (últimos 5 enfrentamientos):
${h2hText}

CUOTAS ACTUALES (europeas):
${oddsText}

Responde ÚNICAMENTE con este JSON (sin texto adicional):
{
  "homeWinProb": <número 0-100>,
  "drawProb": <número 0-100>,
  "awayWinProb": <número 0-100>,
  "over25Prob": <número 0-100>,
  "bttsProb": <número 0-100>,
  "cornersOver95": <número 0-100>,
  "yellowOver35": <número 0-100>,
  "recommendation": "<mercado recomendado: LOCAL, EMPATE, VISITANTE, OVER 2.5, BTTS, etc.>",
  "confidence": "<ALTA|MEDIA|BAJA>",
  "reasoning": "<2-3 oraciones explicando el pronóstico con referencias a los datos>"
}`
}

function parseAndClip(content: string, pp: import("@/types").PoissonProbs | null): PredictionResult {
  const jsonStr = content.replace(/<think>[\s\S]*?<\/think>/g, "").trim()
  const raw = JSON.parse(jsonStr)

  const clip = (val: number, base: number) =>
    Math.round(Math.min(Math.max(val, base - 8), base + 8))

  return {
    homeWinProb:   pp ? clip(Number(raw.homeWinProb) || pp.homeWin, pp.homeWin) : (Number(raw.homeWinProb) || 33),
    drawProb:      pp ? clip(Number(raw.drawProb)    || pp.draw,    pp.draw)    : (Number(raw.drawProb)    || 33),
    awayWinProb:   pp ? clip(Number(raw.awayWinProb) || pp.awayWin, pp.awayWin) : (Number(raw.awayWinProb) || 34),
    over25Prob:    Number(raw.over25Prob)    || 50,
    bttsProb:      Number(raw.bttsProb)      || 50,
    cornersOver95: Number(raw.cornersOver95) || 50,
    yellowOver35:  Number(raw.yellowOver35)  || 50,
    recommendation: String(raw.recommendation || "N/A"),
    confidence:     (String(raw.confidence || "BAJA")) as "ALTA" | "MEDIA" | "BAJA",
    reasoning:      String(raw.reasoning || ""),
  }
}

export async function analyzeMatch(data: MatchAnalysisInput): Promise<PredictionResult> {
  const response = await getGroq().chat.completions.create({
    model: "qwen/qwen3-32b",
    messages: [{ role: "user", content: buildPrompt(data) }],
    temperature: 0.3,
    response_format: { type: "json_object" },
  })

  return parseAndClip(response.choices[0].message.content!, data.poissonProbs)
}

export async function analyzeMatchDeep(data: MatchAnalysisInput): Promise<PredictionResult> {
  const deepPrompt = `${buildPrompt(data)}

Realiza un análisis exhaustivo considerando:
- Motivación de cada equipo (posición en tabla, objetivos de temporada)
- Lesiones y suspensiones relevantes
- Rendimiento en las últimas semanas
- Factores tácticos del enfrentamiento
- Mercados donde hay mayor valor vs las cuotas ofrecidas

Expande el campo "reasoning" a 4-5 oraciones detalladas.`

  const response = await getGroq().chat.completions.create({
    model: "qwen/qwen3-32b",
    messages: [{ role: "user", content: deepPrompt }],
    temperature: 0.2,
    response_format: { type: "json_object" },
  })

  return parseAndClip(response.choices[0].message.content!, data.poissonProbs)
}
