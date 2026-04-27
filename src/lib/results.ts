import { getMatchesToday } from "./football-data"
import { saveMatch, prisma } from "./cache"
import type { AccuracyContext } from "@/types"

function evaluate(recommendation: string, homeScore: number, awayScore: number): boolean {
  const rec = recommendation.toUpperCase()
  if (rec === "LOCAL") return homeScore > awayScore
  if (rec === "EMPATE") return homeScore === awayScore
  if (rec === "VISITANTE") return awayScore > homeScore
  if (rec.includes("OVER 2.5")) return homeScore + awayScore > 2
  if (rec.includes("UNDER 2.5")) return homeScore + awayScore < 3
  if (rec.includes("BTTS") || rec.includes("AMBOS")) return homeScore > 0 && awayScore > 0
  return false
}

export async function checkResults(): Promise<number> {
  // Refresh match statuses from API
  const current = await getMatchesToday()
  for (const m of current) {
    await saveMatch(m)
  }

  // Evaluate predictions for finished matches not yet checked
  const finished = await prisma.match.findMany({
    where: {
      status: "FINISHED",
      homeScore: { not: null },
      awayScore: { not: null },
      prediction: { result: null },
    },
    include: { prediction: true },
  })

  let evaluated = 0
  for (const match of finished) {
    if (!match.prediction || match.homeScore === null || match.awayScore === null) continue
    const correct = evaluate(match.prediction.recommendation, match.homeScore, match.awayScore)
    await prisma.prediction.update({
      where: { id: match.prediction.id },
      data: { result: correct, resultCheckedAt: new Date() },
    })
    evaluated++
  }

  return evaluated
}

export async function getAccuracyContext(leagueCode: string): Promise<AccuracyContext> {
  const since = new Date()
  since.setDate(since.getDate() - 30)

  const predictions = await prisma.prediction.findMany({
    where: { result: { not: null }, resultCheckedAt: { gte: since } },
    include: { match: { select: { league: true } } },
  })

  if (predictions.length === 0) return { overall: null, byMarket: [], byLeague: null }

  const total = predictions.length
  const correct = predictions.filter((p) => p.result).length

  // Calibración por nivel de confianza declarado
  const confMap: Record<string, { total: number; correct: number }> = {}
  for (const p of predictions) {
    const conf = p.confidence
    if (!confMap[conf]) confMap[conf] = { total: 0, correct: 0 }
    confMap[conf].total++
    if (p.result) confMap[conf].correct++
  }

  const leaguePreds = predictions.filter((p) => p.match.league === leagueCode)
  const leagueTotal = leaguePreds.length
  const leagueCorrect = leaguePreds.filter((p) => p.result).length

  return {
    overall: { total, rate: Math.round((correct / total) * 100) },
    byMarket: Object.entries(confMap).map(([market, s]) => ({
      market,
      total: s.total,
      rate: Math.round((s.correct / s.total) * 100),
    })),
    byLeague: leagueTotal >= 5
      ? { league: leagueCode, total: leagueTotal, rate: Math.round((leagueCorrect / leagueTotal) * 100) }
      : null,
  }
}

export async function getAccuracyStats() {
  const since = new Date()
  since.setDate(since.getDate() - 30)

  const predictions = await prisma.prediction.findMany({
    where: { result: { not: null }, resultCheckedAt: { gte: since } },
    include: { match: { select: { matchDate: true } } },
    orderBy: { resultCheckedAt: "asc" },
  })

  const total = predictions.length
  const correct = predictions.filter((p) => p.result === true).length

  // Group by day
  const byDay: Record<string, { total: number; correct: number }> = {}
  for (const p of predictions) {
    const day = new Date(p.match.matchDate).toISOString().split("T")[0]
    if (!byDay[day]) byDay[day] = { total: 0, correct: 0 }
    byDay[day].total++
    if (p.result) byDay[day].correct++
  }

  // Group by market type
  const byMarket: Record<string, { total: number; correct: number }> = {}
  for (const p of predictions) {
    const rec = p.recommendation.toUpperCase()
    let market = "OTRO"
    if (rec === "LOCAL" || rec === "EMPATE" || rec === "VISITANTE") market = "1X2"
    else if (rec.includes("OVER") || rec.includes("UNDER")) market = "OVER/UNDER"
    else if (rec.includes("BTTS") || rec.includes("AMBOS")) market = "BTTS"
    if (!byMarket[market]) byMarket[market] = { total: 0, correct: 0 }
    byMarket[market].total++
    if (p.result) byMarket[market].correct++
  }

  return {
    total,
    correct,
    rate: total > 0 ? Math.round((correct / total) * 100) : null,
    byDay: Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, s]) => ({ date, ...s })),
    byMarket: Object.entries(byMarket).map(([market, s]) => ({ market, ...s })),
  }
}
