import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { PredictionBar } from "./PredictionBar"
import { LEAGUE_NAMES, LEAGUE_FLAGS } from "@/types"
import type { MatchWithPrediction, LeagueCode } from "@/types"

interface MatchCardProps {
  match: MatchWithPrediction
}

function hasValueBet(p: MatchWithPrediction["prediction"]): boolean {
  if (!p) return false
  const markets = [
    { prob: p.homeWinProb, odds: p.oddsHome },
    { prob: p.drawProb, odds: p.oddsDraw },
    { prob: p.awayWinProb, odds: p.oddsAway },
    { prob: p.over25Prob, odds: p.oddsOver25 ?? null },
    { prob: p.bttsProb, odds: p.oddsBttsYes ?? null },
  ]
  return markets.some(({ prob, odds }) => {
    if (!odds || odds <= 1) return false
    return prob - (1 / odds) * 100 > 5
  })
}

function confidenceColor(conf: string) {
  if (conf === "ALTA") return "success"
  if (conf === "MEDIA") return "warning"
  return "secondary"
}

function formatTime(date: Date) {
  return new Date(date).toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Madrid",
  })
}

export function MatchCard({ match }: MatchCardProps) {
  const p = match.prediction

  return (
    <Link href={`/partido/${match.id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="text-xs">
              {LEAGUE_FLAGS[match.league as LeagueCode]} {LEAGUE_NAMES[match.league as LeagueCode]}
            </Badge>
            <span className="text-xs text-muted-foreground">{formatTime(match.matchDate)}</span>
          </div>

          <div className="text-center space-y-1">
            <div className="flex items-center justify-between font-semibold text-sm">
              <span className="flex-1 text-left truncate">{match.homeTeam}</span>
              <span className="mx-2 text-muted-foreground text-xs">vs</span>
              <span className="flex-1 text-right truncate">{match.awayTeam}</span>
            </div>
          </div>

          {p ? (
            <>
              <PredictionBar
                homeProb={p.homeWinProb}
                drawProb={p.drawProb}
                awayProb={p.awayWinProb}
                homeTeam={match.homeTeam}
                awayTeam={match.awayTeam}
              />

              <div className="flex flex-wrap gap-1 text-xs">
                <Badge variant="outline">O/U {p.over25Prob}%</Badge>
                <Badge variant="outline">BTTS {p.bttsProb}%</Badge>
                <Badge variant="outline">Corners {p.cornersOver95}%</Badge>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={confidenceColor(p.confidence) as "success" | "warning" | "secondary"}>
                  {p.recommendation}
                </Badge>
                <span className="text-xs text-muted-foreground">Confianza: {p.confidence}</span>
                {hasValueBet(p) && (
                  <Badge variant="success" className="text-[10px]">VALOR</Badge>
                )}
                {p.result === true && (
                  <Badge variant="success" className="text-[10px]">ACERTADO</Badge>
                )}
                {p.result === false && (
                  <Badge variant="destructive" className="text-[10px]">FALLADO</Badge>
                )}
              </div>
            </>
          ) : (
            <div className="text-xs text-muted-foreground text-center py-2">
              Generando pronóstico...
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}
