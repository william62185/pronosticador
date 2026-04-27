import type { TeamForm, MatchOdds } from "@/types"
import type { RawMatch } from "./football-data"

export interface LeagueAvg {
  homeGoalsAvg: number
  awayGoalsAvg: number
}

export interface PoissonProbs {
  homeWin: number
  draw: number
  awayWin: number
  over25: number
  btts: number
  lambdaHome: number
  lambdaAway: number
}

export function calcLeagueAvg(matches: RawMatch[]): LeagueAvg {
  if (!matches.length) return { homeGoalsAvg: 1.35, awayGoalsAvg: 1.1 }
  const home = matches.reduce((s, m) => s + (m.score.fullTime.home ?? 0), 0)
  const away = matches.reduce((s, m) => s + (m.score.fullTime.away ?? 0), 0)
  return {
    homeGoalsAvg: home / matches.length,
    awayGoalsAvg: away / matches.length,
  }
}

function poissonProb(lambda: number, k: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0
  let logP = -lambda + k * Math.log(lambda)
  for (let i = 1; i <= k; i++) logP -= Math.log(i)
  return Math.exp(logP)
}

function impliedProb(odds: number | null): number | null {
  if (!odds || odds <= 1) return null
  return (1 / odds) * 100
}

// Remove bookmaker margin so implied probs sum to 100
function normalizeMarket(
  h: number | null, d: number | null, a: number | null
): [number | null, number | null, number | null] {
  if (!h || !d || !a) return [h, d, a]
  const total = h + d + a
  return [h / total * 100, d / total * 100, a / total * 100]
}

export function calcPoissonProbs(
  homeStats: TeamForm,
  awayStats: TeamForm,
  league: LeagueAvg,
  odds?: MatchOdds | null
): PoissonProbs {
  const safeDiv = (a: number, b: number) => (b > 0 ? a / b : 1)

  // Fuerza de ataque y defensa normalizadas respecto a la media de liga
  const attackHome  = safeDiv(homeStats.homeGoalsAvg,    league.homeGoalsAvg)
  const defenseHome = safeDiv(homeStats.goalsAgainstHome, league.awayGoalsAvg)
  const attackAway  = safeDiv(awayStats.awayGoalsAvg,    league.awayGoalsAvg)
  const defenseAway = safeDiv(awayStats.goalsAgainstAway, league.homeGoalsAvg)

  const lambdaHome = attackHome * defenseAway * league.homeGoalsAvg
  const lambdaAway = attackAway * defenseHome * league.awayGoalsAvg

  // Matriz de marcadores hasta 8 goles
  const MAX = 8
  let homeWin = 0, draw = 0, awayWin = 0, over25 = 0, btts = 0

  for (let i = 0; i <= MAX; i++) {
    const pi = poissonProb(lambdaHome, i)
    for (let j = 0; j <= MAX; j++) {
      const p = pi * poissonProb(lambdaAway, j)
      if (i > j) homeWin += p
      else if (i === j) draw += p
      else awayWin += p
      if (i + j > 2) over25 += p
      if (i > 0 && j > 0) btts += p
    }
  }

  const rawHome  = Math.round(homeWin * 100)
  const rawDraw  = Math.round(draw * 100)
  const rawAway  = Math.round(awayWin * 100)

  // Si hay cuotas de mercado, blend vectorial cuando algún mercado diverge > 15 pts
  // Primero se elimina el margen de la casa para que las probabilidades sumen 100
  const [mktHome, mktDraw, mktAway] = normalizeMarket(
    impliedProb(odds?.home ?? null),
    impliedProb(odds?.draw ?? null),
    impliedProb(odds?.away ?? null),
  )

  const THRESHOLD = 15
  const maxGap = Math.max(
    mktHome ? Math.abs(rawHome - mktHome) : 0,
    mktDraw ? Math.abs(rawDraw - mktDraw) : 0,
    mktAway ? Math.abs(rawAway - mktAway) : 0,
  )

  let finalHome: number, finalDraw: number, finalAway: number
  if (maxGap > THRESHOLD && mktHome && mktDraw && mktAway) {
    // Blend 50/50 vectorial y normalizar a 100%
    const bH = rawHome * 0.5 + mktHome * 0.5
    const bD = rawDraw  * 0.5 + mktDraw  * 0.5
    const bA = rawAway  * 0.5 + mktAway  * 0.5
    const tot = bH + bD + bA
    finalHome = Math.round(bH / tot * 100)
    finalDraw = Math.round(bD / tot * 100)
    finalAway = 100 - finalHome - finalDraw
  } else {
    finalHome = rawHome
    finalDraw = rawDraw
    finalAway = rawAway
  }

  return {
    homeWin:    finalHome,
    draw:       finalDraw,
    awayWin:    finalAway,
    over25:     Math.round(over25 * 100),
    btts:       Math.round(btts * 100),
    lambdaHome: Math.round(lambdaHome * 100) / 100,
    lambdaAway: Math.round(lambdaAway * 100) / 100,
  }
}
