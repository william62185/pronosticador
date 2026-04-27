export type LeagueCode = "PL" | "PD" | "SA" | "BL1" | "FL1"

export type MatchStatus = "SCHEDULED" | "IN_PLAY" | "PAUSED" | "FINISHED" | "CANCELLED" | "POSTPONED"

export type Confidence = "ALTA" | "MEDIA" | "BAJA"

export interface TeamForm {
  homeGoalsAvg: number
  awayGoalsAvg: number
  goalsAgainstAvg: number
  goalsAgainstHome: number
  goalsAgainstAway: number
  cornersAvg: number
  yellowsAvg: number
  lastFive: ("W" | "D" | "L")[]
  homeWins: number
  homeDraws: number
  homeLosses: number
  awayWins: number
  awayDraws: number
  awayLosses: number
  cleanSheetsHome: number
  cleanSheetsAway: number
}

export interface StandingInfo {
  position: number
  points: number
  goalDifference: number
  played: number
}

export interface H2HResult {
  date: string
  homeTeam: string
  awayTeam: string
  homeScore: number
  awayScore: number
}

export interface TeamStats {
  teamId: number
  form: TeamForm
  h2h: H2HResult[]
}

export interface MatchOdds {
  home: number | null
  draw: number | null
  away: number | null
  over25: number | null
  under25: number | null
  bttsYes: number | null
  bttsNo: number | null
}

export interface Prediction {
  id: string
  matchId: string
  homeWinProb: number
  drawProb: number
  awayWinProb: number
  over25Prob: number
  bttsProb: number
  cornersOver95: number
  yellowOver35: number
  oddsHome: number | null
  oddsDraw: number | null
  oddsAway: number | null
  oddsOver25: number | null
  oddsBttsYes: number | null
  recommendation: string
  confidence: Confidence
  reasoning: string
  result: boolean | null
  resultCheckedAt: Date | null
  generatedAt: Date
}

export interface Match {
  id: string
  homeTeam: string
  awayTeam: string
  homeTeamId: number | null
  awayTeamId: number | null
  league: LeagueCode
  matchDate: Date
  status: MatchStatus
  homeScore: number | null
  awayScore: number | null
  cachedAt: Date
  updatedAt: Date
}

export interface MatchWithPrediction extends Match {
  prediction: Prediction | null
}

export interface CombinationPick {
  matchId: string
  homeTeam: string
  awayTeam: string
  market: string
  recommendation: string
  odds: number
  confidence: Confidence
}

export interface CombinationData {
  id: string
  date: string
  picks: CombinationPick[]
  estimatedOdds: number
  confidence: Confidence
  reasoning: string
  generatedAt: Date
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

export interface AccuracyContext {
  overall: { total: number; rate: number } | null
  byMarket: { market: string; total: number; rate: number }[]
  byLeague: { league: string; total: number; rate: number } | null
}

export interface MatchAnalysisInput {
  homeTeam: string
  awayTeam: string
  league: string
  matchDate: string
  homeStats: TeamForm | null
  awayStats: TeamForm | null
  homeStanding: StandingInfo | null
  awayStanding: StandingInfo | null
  h2h: H2HResult[]
  odds: MatchOdds | null
  accuracyContext: AccuracyContext | null
  poissonProbs: PoissonProbs | null
}

export interface PredictionResult {
  homeWinProb: number
  drawProb: number
  awayWinProb: number
  over25Prob: number
  bttsProb: number
  cornersOver95: number
  yellowOver35: number
  recommendation: string
  confidence: Confidence
  reasoning: string
}

export const LEAGUE_NAMES: Record<LeagueCode, string> = {
  PL: "Premier League",
  PD: "La Liga",
  SA: "Serie A",
  BL1: "Bundesliga",
  FL1: "Ligue 1",
}

export const LEAGUE_FLAGS: Record<LeagueCode, string> = {
  PL: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
  PD: "🇪🇸",
  SA: "🇮🇹",
  BL1: "🇩🇪",
  FL1: "🇫🇷",
}
