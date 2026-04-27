import type { Match, LeagueCode, MatchStatus, StandingInfo, TeamForm, H2HResult } from "@/types"
import { getApiCache, setApiCache } from "./cache"

const BASE_URL = "https://api.football-data.org/v4"
const LEAGUES: LeagueCode[] = ["PL", "PD", "SA", "BL1", "FL1"]

async function fetchFD(path: string) {
  const key = `fd:${path}`
  const cached = await getApiCache(key)
  if (cached) return cached

  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_API_KEY! },
    next: { revalidate: 0 },
  })

  if (!res.ok) throw new Error(`football-data.org error ${res.status}: ${path}`)
  const data = await res.json()
  await setApiCache(key, path, data)
  return data
}

function mapMatch(m: {
  id: number
  homeTeam: { id: number; name: string; shortName: string }
  awayTeam: { id: number; name: string; shortName: string }
  competition: { code: string }
  utcDate: string
  status: string
  score: { fullTime: { home: number | null; away: number | null } }
}): Match {
  return {
    id: String(m.id),
    homeTeam: m.homeTeam.shortName || m.homeTeam.name,
    awayTeam: m.awayTeam.shortName || m.awayTeam.name,
    homeTeamId: m.homeTeam.id,
    awayTeamId: m.awayTeam.id,
    league: m.competition.code as LeagueCode,
    matchDate: new Date(m.utcDate),
    status: m.status as MatchStatus,
    homeScore: m.score.fullTime.home ?? null,
    awayScore: m.score.fullTime.away ?? null,
    cachedAt: new Date(),
    updatedAt: new Date(),
  }
}

export async function getMatchesToday(): Promise<Match[]> {
  const today = new Date().toISOString().split("T")[0]

  const results = await Promise.allSettled(
    LEAGUES.map((league) =>
      fetchFD(`/competitions/${league}/matches?dateFrom=${today}&dateTo=${today}`)
    )
  )

  const matches: Match[] = []
  for (const result of results) {
    if (result.status === "fulfilled") {
      for (const m of result.value.matches ?? []) {
        matches.push(mapMatch(m))
      }
    }
  }

  return matches
}

export interface RawMatch {
  homeTeam: { id: number }
  awayTeam: { id: number }
  score: { fullTime: { home: number | null; away: number | null } }
  utcDate: string
}

export async function getSeasonMatches(leagueCode: string): Promise<RawMatch[]> {
  const today = new Date().toISOString().split("T")[0]
  // Temporada europea arranca en agosto — usamos 270 días para cubrir la temporada completa
  const since = new Date()
  since.setDate(since.getDate() - 270)
  const dateFrom = since.toISOString().split("T")[0]

  const data = await fetchFD(
    `/competitions/${leagueCode}/matches?dateFrom=${dateFrom}&dateTo=${today}&status=FINISHED`
  )
  return data?.matches ?? []
}

export function calcTeamStats(teamId: number, matches: RawMatch[]): TeamForm {
  const teamMatches = matches
    .filter((m) => m.homeTeam.id === teamId || m.awayTeam.id === teamId)
    .sort((a, b) => new Date(b.utcDate).getTime() - new Date(a.utcDate).getTime())

  if (teamMatches.length === 0) {
    return {
      homeGoalsAvg: 1.2, awayGoalsAvg: 1.2, goalsAgainstAvg: 1.2,
      goalsAgainstHome: 1.2, goalsAgainstAway: 1.2,
      cornersAvg: 5, yellowsAvg: 2, lastFive: [],
      homeWins: 0, homeDraws: 0, homeLosses: 0,
      awayWins: 0, awayDraws: 0, awayLosses: 0,
      cleanSheetsHome: 0, cleanSheetsAway: 0,
    }
  }

  const homeMatches = teamMatches.filter((m) => m.homeTeam.id === teamId)
  const awayMatches = teamMatches.filter((m) => m.awayTeam.id === teamId)

  const avg = (nums: number[]) => nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0

  const homeGoals = homeMatches.map((m) => m.score.fullTime.home ?? 0)
  const homeConceded = homeMatches.map((m) => m.score.fullTime.away ?? 0)
  const awayGoals = awayMatches.map((m) => m.score.fullTime.away ?? 0)
  const awayConceded = awayMatches.map((m) => m.score.fullTime.home ?? 0)

  const homeWins = homeMatches.filter((m) => (m.score.fullTime.home ?? 0) > (m.score.fullTime.away ?? 0)).length
  const homeDraws = homeMatches.filter((m) => m.score.fullTime.home === m.score.fullTime.away).length
  const homeLosses = homeMatches.length - homeWins - homeDraws
  const awayWins = awayMatches.filter((m) => (m.score.fullTime.away ?? 0) > (m.score.fullTime.home ?? 0)).length
  const awayDraws = awayMatches.filter((m) => m.score.fullTime.home === m.score.fullTime.away).length
  const awayLosses = awayMatches.length - awayWins - awayDraws

  const lastFive = teamMatches.slice(0, 5).reverse().map((m): "W" | "D" | "L" => {
    const isHome = m.homeTeam.id === teamId
    const scored = isHome ? (m.score.fullTime.home ?? 0) : (m.score.fullTime.away ?? 0)
    const conceded = isHome ? (m.score.fullTime.away ?? 0) : (m.score.fullTime.home ?? 0)
    if (scored > conceded) return "W"
    if (scored === conceded) return "D"
    return "L"
  })

  return {
    homeGoalsAvg: Math.round(avg(homeGoals) * 100) / 100,
    awayGoalsAvg: Math.round(avg(awayGoals) * 100) / 100,
    goalsAgainstAvg: Math.round(avg([...homeConceded, ...awayConceded]) * 100) / 100,
    goalsAgainstHome: Math.round(avg(homeConceded) * 100) / 100,
    goalsAgainstAway: Math.round(avg(awayConceded) * 100) / 100,
    cornersAvg: 5,
    yellowsAvg: 2,
    lastFive,
    homeWins, homeDraws, homeLosses,
    awayWins, awayDraws, awayLosses,
    cleanSheetsHome: homeMatches.filter((m) => (m.score.fullTime.away ?? 1) === 0).length,
    cleanSheetsAway: awayMatches.filter((m) => (m.score.fullTime.home ?? 1) === 0).length,
  }
}

export function calcH2H(team1Id: number, team2Id: number, matches: RawMatch[]): H2HResult[] {
  return matches
    .filter(
      (m) =>
        (m.homeTeam.id === team1Id && m.awayTeam.id === team2Id) ||
        (m.homeTeam.id === team2Id && m.awayTeam.id === team1Id)
    )
    .sort((a, b) => new Date(b.utcDate).getTime() - new Date(a.utcDate).getTime())
    .slice(0, 5)
    .map((m) => ({
      date: m.utcDate,
      homeTeam: String(m.homeTeam.id),
      awayTeam: String(m.awayTeam.id),
      homeScore: m.score.fullTime.home ?? 0,
      awayScore: m.score.fullTime.away ?? 0,
    }))
}

export async function getStandings(leagueCode: string): Promise<Map<number, StandingInfo>> {
  const map = new Map<number, StandingInfo>()
  try {
    const data = await fetchFD(`/competitions/${leagueCode}/standings`)
    const table = data?.standings?.[0]?.table ?? []
    for (const row of table) {
      map.set(row.team.id, {
        position: row.position,
        points: row.points,
        goalDifference: row.goalDifference,
        played: row.playedGames,
      })
    }
  } catch {
    // standings not critical
  }
  return map
}
