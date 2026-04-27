import { NextResponse } from "next/server"
import { prisma, savePrediction } from "@/lib/cache"
import { getSeasonMatches, calcTeamStats, calcH2H } from "@/lib/football-data"
import { calcLeagueAvg, calcPoissonProbs } from "@/lib/poisson"
import { getOddsForMatch } from "@/lib/odds-api"
import { analyzeMatchDeep } from "@/lib/groq"
import { getAccuracyContext } from "@/lib/results"

export const dynamic = "force-dynamic"

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const match = await prisma.match.findUnique({
      where: { id },
      include: { prediction: true },
    })

    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 })
    }

    const [seasonMatches, oddsResult, accuracy] = await Promise.allSettled([
      getSeasonMatches(match.league),
      getOddsForMatch(match.homeTeam, match.awayTeam, match.league),
      getAccuracyContext(match.league),
    ])

    const matches = seasonMatches.status === "fulfilled" ? seasonMatches.value : []
    const homeStats = match.homeTeamId ? calcTeamStats(match.homeTeamId, matches) : null
    const awayStats = match.awayTeamId ? calcTeamStats(match.awayTeamId, matches) : null
    const h2h = (match.homeTeamId && match.awayTeamId)
      ? calcH2H(match.homeTeamId, match.awayTeamId, matches)
      : []
    const oddsData = oddsResult.status === "fulfilled" ? oddsResult.value : null

    const leagueAvg = calcLeagueAvg(matches)
    const poissonProbs = (homeStats && awayStats)
      ? calcPoissonProbs(homeStats, awayStats, leagueAvg, oddsData)
      : null

    const analysis = await analyzeMatchDeep({
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      league: match.league,
      matchDate: match.matchDate.toISOString().split("T")[0],
      homeStats,
      awayStats,
      homeStanding: null,
      awayStanding: null,
      h2h,
      odds: oddsData,
      accuracyContext: accuracy.status === "fulfilled" ? accuracy.value : null,
      poissonProbs,
    })

    const prediction = await savePrediction({
      matchId: match.id,
      ...analysis,
      oddsHome: oddsData?.home ?? null,
      oddsDraw: oddsData?.draw ?? null,
      oddsAway: oddsData?.away ?? null,
      oddsOver25: oddsData?.over25 ?? null,
      oddsBttsYes: oddsData?.bttsYes ?? null,
    })

    return NextResponse.json({
      ...match,
      prediction,
      homeStats,
      awayStats,
      h2h,
      odds: oddsData,
    })
  } catch (err) {
    console.error("GET /api/match/[id] error:", err)
    return NextResponse.json({ error: "Error fetching match" }, { status: 500 })
  }
}
