import { getMatchesToday, getStandings, getSeasonMatches, calcTeamStats, calcH2H } from "./football-data"
import { calcLeagueAvg, calcPoissonProbs } from "./poisson"
import { getOddsForMatch } from "./odds-api"
import { analyzeMatch } from "./groq"
import { saveMatch, savePrediction } from "./cache"
import { getAccuracyContext } from "./results"
import type { MatchWithPrediction, StandingInfo, AccuracyContext } from "@/types"

async function analyzeOne(
  match: {
    id: string
    homeTeam: string
    awayTeam: string
    homeTeamId: number | null
    awayTeamId: number | null
    league: string
    matchDate: Date
    status: string
    homeScore: number | null
    awayScore: number | null
  },
  standings: Map<number, StandingInfo>,
  accuracy: AccuracyContext | null,
  seasonMatches: import("./football-data").RawMatch[]
): Promise<MatchWithPrediction | null> {
  try {
    await saveMatch(match)

    const homeStats = match.homeTeamId ? calcTeamStats(match.homeTeamId, seasonMatches) : null
    const awayStats = match.awayTeamId ? calcTeamStats(match.awayTeamId, seasonMatches) : null
    const h2h = (match.homeTeamId && match.awayTeamId)
      ? calcH2H(match.homeTeamId, match.awayTeamId, seasonMatches)
      : []
    const [oddsResult] = await Promise.allSettled([
      getOddsForMatch(match.homeTeam, match.awayTeam, match.league),
    ])
    const odds = oddsResult.status === "fulfilled" ? oddsResult.value : null

    const leagueAvg = calcLeagueAvg(seasonMatches)
    const poissonProbs = (homeStats && awayStats)
      ? calcPoissonProbs(homeStats, awayStats, leagueAvg, odds)
      : null

    const prediction = await analyzeMatch({
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      league: match.league,
      matchDate: match.matchDate.toISOString().split("T")[0],
      homeStats,
      awayStats,
      homeStanding: match.homeTeamId ? (standings.get(match.homeTeamId) ?? null) : null,
      awayStanding: match.awayTeamId ? (standings.get(match.awayTeamId) ?? null) : null,
      h2h,
      odds,
      accuracyContext: accuracy,
      poissonProbs,
    })

    const oddsData = odds

    const savedPrediction = await savePrediction({
      matchId: match.id,
      ...prediction,
      oddsHome: oddsData?.home ?? null,
      oddsDraw: oddsData?.draw ?? null,
      oddsAway: oddsData?.away ?? null,
      oddsOver25: oddsData?.over25 ?? null,
      oddsBttsYes: oddsData?.bttsYes ?? null,
    })

    return {
      ...(match as MatchWithPrediction),
      prediction: {
        ...savedPrediction,
        confidence: savedPrediction.confidence as "ALTA" | "MEDIA" | "BAJA",
      },
    }
  } catch (err) {
    console.error(`Error analyzing match ${match.id}:`, err)
    return null
  }
}

export async function generatePredictions(date: string): Promise<MatchWithPrediction[]> {
  const matches = await getMatchesToday()

  const filtered = matches.filter((m) => {
    const matchDay = m.matchDate.toISOString().split("T")[0]
    return matchDay === date
  })

  const leagues = [...new Set(filtered.map((m) => m.league))]

  // Fetch standings, season matches, and accuracy context — once per league, in parallel
  const [standingsList, seasonMatchesList, accuracyByLeague] = await Promise.all([
    Promise.allSettled(leagues.map((l) => getStandings(l))),
    Promise.allSettled(leagues.map((l) => getSeasonMatches(l))),
    Promise.allSettled(leagues.map((l) => getAccuracyContext(l))),
  ])

  const standings = new Map<number, import("@/types").StandingInfo>()
  for (const s of standingsList) {
    if (s.status === "fulfilled") {
      for (const [id, info] of s.value) standings.set(id, info)
    }
  }

  const seasonMatchesMap = new Map<string, import("./football-data").RawMatch[]>()
  for (let i = 0; i < leagues.length; i++) {
    const r = seasonMatchesList[i]
    if (r.status === "fulfilled") seasonMatchesMap.set(leagues[i], r.value)
  }

  const accuracyMap = new Map<string, AccuracyContext>()
  for (let i = 0; i < leagues.length; i++) {
    const r = accuracyByLeague[i]
    if (r.status === "fulfilled") accuracyMap.set(leagues[i], r.value)
  }

  const CONCURRENCY = 5
  const results: MatchWithPrediction[] = []

  for (let i = 0; i < filtered.length; i += CONCURRENCY) {
    const batch = filtered.slice(i, i + CONCURRENCY)
    const batchResults = await Promise.allSettled(
      batch.map((m) => analyzeOne(
        m,
        standings,
        accuracyMap.get(m.league) ?? null,
        seasonMatchesMap.get(m.league) ?? []
      ))
    )
    for (const r of batchResults) {
      if (r.status === "fulfilled" && r.value) results.push(r.value)
    }
  }

  return results
}
