import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Prediction, MatchOdds } from "@/types"

interface OddsComparisonProps {
  prediction: Prediction
  odds: MatchOdds | null
  homeTeam: string
  awayTeam: string
}

function impliedProb(odds: number | null): number | null {
  if (!odds || odds <= 1) return null
  return Math.round((1 / odds) * 100)
}

function edge(calcProb: number, odds: number | null): number | null {
  const implied = impliedProb(odds)
  if (implied === null) return null
  return Math.round((calcProb - implied) * 10) / 10
}

export function OddsComparison({ prediction, homeTeam, awayTeam }: OddsComparisonProps) {
  const rows = [
    { label: homeTeam, calcProb: prediction.homeWinProb, odds: prediction.oddsHome },
    { label: "Empate", calcProb: prediction.drawProb, odds: prediction.oddsDraw },
    { label: awayTeam, calcProb: prediction.awayWinProb, odds: prediction.oddsAway },
    { label: "Over 2.5", calcProb: prediction.over25Prob, odds: prediction.oddsOver25 ?? null },
    { label: "BTTS", calcProb: prediction.bttsProb, odds: prediction.oddsBttsYes ?? null },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Cuotas vs Probabilidad calculada</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {rows.map((row, i) => {
            const e = edge(row.calcProb, row.odds)
            const isValue = e !== null && e > 5
            return (
              <div key={i} className="flex items-center gap-3">
                <span className="w-24 text-sm font-medium truncate">{row.label}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${isValue ? "bg-green-500" : "bg-blue-400"}`}
                    style={{ width: `${row.calcProb}%` }}
                  />
                </div>
                <span className="w-10 text-right text-sm font-mono">{row.calcProb}%</span>
                {row.odds ? (
                  <span className="w-10 text-right text-xs text-muted-foreground font-mono">
                    {row.odds.toFixed(2)}
                  </span>
                ) : (
                  <span className="w-10 text-right text-xs text-muted-foreground">—</span>
                )}
                {isValue ? (
                  <Badge variant="success" className="text-[10px] shrink-0">
                    +{e}%
                  </Badge>
                ) : (
                  <span className="w-12" />
                )}
              </div>
            )
          })}
        </div>
        <p className="text-[11px] text-muted-foreground mt-3">
          Verde = valor detectado (nuestra prob supera la implícita en las cuotas en más de 5 puntos)
        </p>
      </CardContent>
    </Card>
  )
}
