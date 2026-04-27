import type { MatchOdds } from "@/types"
import { getApiCache, setApiCache } from "./cache"

const BASE_URL = "https://api.the-odds-api.com/v4"

const SPORT_MAP: Record<string, string> = {
  PL: "soccer_epl",
  PD: "soccer_spain_la_liga",
  SA: "soccer_italy_serie_a",
  BL1: "soccer_germany_bundesliga",
  FL1: "soccer_france_ligue_one",
}

export async function getOddsForMatch(
  homeTeam: string,
  awayTeam: string,
  league: string
): Promise<MatchOdds | null> {
  const sport = SPORT_MAP[league]
  if (!sport) return null

  const cacheKey = `odds:${sport}:${new Date().toISOString().split("T")[0]}`

  try {
    let data = await getApiCache(cacheKey)

    if (!data) {
      const url = `${BASE_URL}/sports/${sport}/odds?apiKey=${process.env.ODDS_API_KEY}&regions=eu&markets=h2h,totals&oddsFormat=decimal`
      const res = await fetch(url, { next: { revalidate: 0 } })
      if (!res.ok) return null
      data = await res.json()
      await setApiCache(cacheKey, url, data)
    }

    const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
    const nhome = normalize(homeTeam)
    const naway = normalize(awayTeam)

    const match = (data as {
      home_team: string
      away_team: string
      bookmakers: {
        markets: {
          key: string
          outcomes: { name: string; price: number }[]
        }[]
      }[]
    }[]).find(
      (m) => normalize(m.home_team).includes(nhome.slice(0, 4)) || normalize(m.away_team).includes(naway.slice(0, 4))
    )

    if (!match || !match.bookmakers?.length) return null

    const bk = match.bookmakers[0]
    const h2h = bk.markets.find((m) => m.key === "h2h")
    const totals = bk.markets.find((m) => m.key === "totals")

    return {
      home: h2h?.outcomes.find((o) => o.name === match.home_team)?.price ?? null,
      draw: h2h?.outcomes.find((o) => o.name === "Draw")?.price ?? null,
      away: h2h?.outcomes.find((o) => o.name === match.away_team)?.price ?? null,
      over25: totals?.outcomes.find((o) => o.name === "Over")?.price ?? null,
      under25: totals?.outcomes.find((o) => o.name === "Under")?.price ?? null,
      bttsYes: null,
      bttsNo: null,
    }
  } catch {
    return null
  }
}
