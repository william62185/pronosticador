import { saveCombinations } from "./cache"
import type { MatchWithPrediction, CombinationData, CombinationPick } from "@/types"

const MARKET_ODDS_MAP: Record<string, (p: MatchWithPrediction["prediction"]) => number | null> = {
  LOCAL:         (p) => p?.oddsHome ?? null,
  EMPATE:        (p) => p?.oddsDraw ?? null,
  VISITANTE:     (p) => p?.oddsAway ?? null,
  "OVER 2.5":    (p) => p?.oddsOver25 ?? null,
  "AMBOS MARCAN":(p) => p?.oddsBttsYes ?? null,
}

function marketFromRec(rec: string): string {
  const r = rec.toUpperCase()
  if (r === "LOCAL" || r === "EMPATE" || r === "VISITANTE") return "1X2"
  if (r.includes("OVER") || r.includes("UNDER")) return "OVER/UNDER"
  if (r.includes("BTTS") || r.includes("AMBOS")) return "BTTS"
  return "OTRO"
}

function valueEdge(prob: number, odds: number | null): number {
  if (!odds || odds <= 1) return 0
  return prob - (1 / odds) * 100
}

function pickFromMatch(m: MatchWithPrediction): CombinationPick | null {
  const p = m.prediction
  if (!p || p.confidence === "BAJA") return null

  const rec = p.recommendation.toUpperCase()
  const getOdds = MARKET_ODDS_MAP[rec]
  const odds = getOdds ? (getOdds(p) ?? 1.85) : 1.85

  // La probabilidad del mercado recomendado
  const probMap: Record<string, number> = {
    LOCAL:          p.homeWinProb,
    EMPATE:         p.drawProb,
    VISITANTE:      p.awayWinProb,
    "OVER 2.5":     p.over25Prob,
    "AMBOS MARCAN": p.bttsProb,
  }
  const prob = probMap[rec] ?? 50

  // Descartamos picks donde el modelo no tiene convicción mínima
  if (prob < 45) return null

  return {
    matchId: m.id,
    homeTeam: m.homeTeam,
    awayTeam: m.awayTeam,
    market: marketFromRec(rec),
    recommendation: p.recommendation,
    odds,
    confidence: p.confidence as "ALTA" | "MEDIA",
  }
}

export async function generateCombinations(
  predictions: MatchWithPrediction[]
): Promise<CombinationData[]> {
  const today = new Date().toISOString().split("T")[0]

  const picks = predictions
    .map(pickFromMatch)
    .filter((p): p is CombinationPick => p !== null)
    // Ordenar: ALTA primero, luego por edge vs cuotas (mayor valor primero)
    .sort((a, b) => {
      if (a.confidence !== b.confidence) return a.confidence === "ALTA" ? -1 : 1
      const pa = predictions.find((m) => m.id === a.matchId)?.prediction
      const pb = predictions.find((m) => m.id === b.matchId)?.prediction
      const edgeA = valueEdge(
        pa ? ({ LOCAL: pa.homeWinProb, EMPATE: pa.drawProb, VISITANTE: pa.awayWinProb, "OVER 2.5": pa.over25Prob, "AMBOS MARCAN": pa.bttsProb }[a.recommendation.toUpperCase()] ?? 50) : 50,
        a.odds
      )
      const edgeB = valueEdge(
        pb ? ({ LOCAL: pb.homeWinProb, EMPATE: pb.drawProb, VISITANTE: pb.awayWinProb, "OVER 2.5": pb.over25Prob, "AMBOS MARCAN": pb.bttsProb }[b.recommendation.toUpperCase()] ?? 50) : 50,
        b.odds
      )
      return edgeB - edgeA
    })

  if (picks.length < 2) return []

  const makeCombo = (selected: CombinationPick[], label: string): CombinationData => {
    const totalOdds = Math.round(selected.reduce((acc, p) => acc * p.odds, 1) * 100) / 100
    const allAlta = selected.every((p) => p.confidence === "ALTA")
    return {
      id: `${today}-${label}`,
      date: today,
      picks: selected,
      estimatedOdds: totalOdds,
      confidence: allAlta ? "ALTA" : "MEDIA",
      reasoning: `Combinada ${label}: ${selected.length} picks ordenados por confianza y valor vs cuotas.`,
      generatedAt: new Date(),
    }
  }

  const combos: CombinationData[] = []

  // Siempre generamos la combinada con los mejores picks disponibles
  combos.push(makeCombo(picks.slice(0, 2), "doble"))

  if (picks.length >= 3) combos.push(makeCombo(picks.slice(0, 3), "triple"))
  if (picks.length >= 4) combos.push(makeCombo(picks.slice(0, 4), "cuádruple"))

  await saveCombinations(
    combos.map((c) => ({
      date: c.date,
      picks: JSON.stringify(c.picks),
      estimatedOdds: c.estimatedOdds,
      confidence: c.confidence,
      reasoning: c.reasoning,
    }))
  )

  return combos
}
