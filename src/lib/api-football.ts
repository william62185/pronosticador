import type { TeamForm, H2HResult } from "@/types"
import { getApiCache, setApiCache } from "./cache"

const BASE_URL = "https://v3.football.api-sports.io"

const LEAGUE_MAP: Record<string, number> = {
  PL: 39,
  PD: 140,
  SA: 135,
  BL1: 78,
  FL1: 61,
}

async function fetchAF(path: string, cacheKey: string) {
  const cached = await getApiCache(`af:${cacheKey}`)
  if (cached) return cached

  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      "x-apisports-key": process.env.API_FOOTBALL_KEY!,
    },
    next: { revalidate: 0 },
  })

  if (!res.ok) throw new Error(`api-football error ${res.status}: ${path}`)
  const data = await res.json()

  if (data.errors && Object.keys(data.errors).length > 0) {
    throw new Error(`api-football errors: ${JSON.stringify(data.errors)}`)
  }

  await setApiCache(`af:${cacheKey}`, path, data)
  return data
}

function resultToWDL(homeGoals: number, awayGoals: number, isHome: boolean): "W" | "D" | "L" {
  if (homeGoals === awayGoals) return "D"
  const homeWon = homeGoals > awayGoals
  return (isHome ? homeWon : !homeWon) ? "W" : "L"
}

function currentSeason(): number {
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  return month >= 8 ? year : year - 1
}

export async function getTeamForm(teamId: number, leagueCode: string): Promise<TeamForm | null> {
  const season = currentSeason()
  const leagueId = LEAGUE_MAP[leagueCode] ?? 39

  try {
    const [fixturesData, statsData] = await Promise.allSettled([
      fetchAF(
        `/fixtures?team=${teamId}&last=5&league=${leagueId}&season=${season}`,
        `form:${teamId}:${leagueId}:${season}`
      ),
      fetchAF(
        `/teams/statistics?team=${teamId}&league=${leagueId}&season=${season}`,
        `stats:${teamId}:${leagueId}:${season}`
      ),
    ])

    const lastFive: ("W" | "D" | "L")[] = []
    if (fixturesData.status === "fulfilled") {
      const fixtures = fixturesData.value.response ?? []
      for (const f of fixtures.slice(-5)) {
        const isHome = f.teams.home.id === teamId
        const home = f.goals.home ?? 0
        const away = f.goals.away ?? 0
        lastFive.push(resultToWDL(home, away, isHome))
      }
    }

    let homeGoalsAvg = 1.2, awayGoalsAvg = 1.2
    let goalsAgainstAvg = 1.2, goalsAgainstHome = 1.2, goalsAgainstAway = 1.2
    let cornersAvg = 5, yellowsAvg = 2
    let homeWins = 0, homeDraws = 0, homeLosses = 0
    let awayWins = 0, awayDraws = 0, awayLosses = 0
    let cleanSheetsHome = 0, cleanSheetsAway = 0

    if (statsData.status === "fulfilled") {
      const s = statsData.value.response
      if (s) {
        homeGoalsAvg = parseFloat(s.goals?.for?.average?.home ?? "1.2")
        awayGoalsAvg = parseFloat(s.goals?.for?.average?.away ?? "1.2")
        goalsAgainstAvg = parseFloat(s.goals?.against?.average?.total ?? "1.2")
        goalsAgainstHome = parseFloat(s.goals?.against?.average?.home ?? "1.2")
        goalsAgainstAway = parseFloat(s.goals?.against?.average?.away ?? "1.2")
        homeWins = s.fixtures?.wins?.home ?? 0
        homeDraws = s.fixtures?.draws?.home ?? 0
        homeLosses = s.fixtures?.loses?.home ?? 0
        awayWins = s.fixtures?.wins?.away ?? 0
        awayDraws = s.fixtures?.draws?.away ?? 0
        awayLosses = s.fixtures?.loses?.away ?? 0
        cleanSheetsHome = s.clean_sheet?.home ?? 0
        cleanSheetsAway = s.clean_sheet?.away ?? 0
        cornersAvg = parseFloat(s.cards?.yellow?.total ?? "0") > 0 ? cornersAvg : 5
        yellowsAvg = s.cards?.yellow
          ? Object.values(s.cards.yellow as Record<string, { total: number | null }>)
              .reduce((sum, v) => sum + (v?.total ?? 0), 0) /
            Math.max(s.fixtures?.played?.total ?? 1, 1)
          : 2
      }
    }

    return {
      homeGoalsAvg, awayGoalsAvg, goalsAgainstAvg, goalsAgainstHome, goalsAgainstAway,
      cornersAvg, yellowsAvg, lastFive,
      homeWins, homeDraws, homeLosses,
      awayWins, awayDraws, awayLosses,
      cleanSheetsHome, cleanSheetsAway,
    }
  } catch {
    return null
  }
}

export async function getH2H(team1Id: number, team2Id: number): Promise<H2HResult[]> {
  try {
    const data = await fetchAF(
      `/fixtures/headtohead?h2h=${team1Id}-${team2Id}&last=5`,
      `h2h:${team1Id}:${team2Id}`
    )

    return (data.response ?? []).slice(0, 5).map((f: {
      teams: {
        home: { name: string }
        away: { name: string }
      }
      fixture: { date: string }
      goals: { home: number | null; away: number | null }
    }) => ({
      date: f.fixture.date,
      homeTeam: f.teams.home.name,
      awayTeam: f.teams.away.name,
      homeScore: f.goals.home ?? 0,
      awayScore: f.goals.away ?? 0,
    }))
  } catch {
    return []
  }
}
