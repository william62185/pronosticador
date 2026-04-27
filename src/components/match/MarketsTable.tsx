import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Prediction, MatchOdds } from "@/types"

interface MarketsTableProps {
  prediction: Prediction
  odds: MatchOdds | null
}

function impliedProb(odds: number | null): number | null {
  if (!odds || odds <= 1) return null
  return Math.round((1 / odds) * 100)
}

function hasValue(calcProb: number, odds: number | null): boolean {
  const implied = impliedProb(odds)
  if (!implied) return false
  return calcProb > implied + 5
}

interface MarketRow {
  market: string
  description: string
  calcProb: number
  odds: number | null
}

export function MarketsTable({ prediction, odds }: MarketsTableProps) {
  const rows: MarketRow[] = [
    { market: "1X2", description: "Victoria local", calcProb: prediction.homeWinProb, odds: prediction.oddsHome },
    { market: "1X2", description: "Empate", calcProb: prediction.drawProb, odds: prediction.oddsDraw },
    { market: "1X2", description: "Victoria visitante", calcProb: prediction.awayWinProb, odds: prediction.oddsAway },
    { market: "Over/Under", description: "Over 2.5 goles", calcProb: prediction.over25Prob, odds: odds?.over25 ?? null },
    { market: "Over/Under", description: "Under 2.5 goles", calcProb: 100 - prediction.over25Prob, odds: odds?.under25 ?? null },
    { market: "BTTS", description: "Ambos marcan — Sí", calcProb: prediction.bttsProb, odds: odds?.bttsYes ?? null },
    { market: "Corners", description: "Over 9.5 corners", calcProb: prediction.cornersOver95, odds: null },
    { market: "Tarjetas", description: "Over 3.5 amarillas", calcProb: prediction.yellowOver35, odds: null },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Mercados</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="text-left pb-2">Mercado</th>
                <th className="text-left pb-2">Descripción</th>
                <th className="text-right pb-2">Prob. calculada</th>
                <th className="text-right pb-2">Cuota</th>
                <th className="text-right pb-2">Prob. implícita</th>
                <th className="text-right pb-2">Valor</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const implied = impliedProb(row.odds)
                const value = hasValue(row.calcProb, row.odds)
                return (
                  <tr key={i} className={`border-b last:border-0 ${value ? "bg-green-50 dark:bg-green-950/20" : ""}`}>
                    <td className="py-2 text-xs text-muted-foreground">{row.market}</td>
                    <td className="py-2 font-medium">{row.description}</td>
                    <td className="py-2 text-right font-mono">{row.calcProb}%</td>
                    <td className="py-2 text-right font-mono">{row.odds ? row.odds.toFixed(2) : "—"}</td>
                    <td className="py-2 text-right font-mono text-muted-foreground">
                      {implied ? `${implied}%` : "—"}
                    </td>
                    <td className="py-2 text-right">
                      {value && <Badge variant="success" className="text-[10px]">Valor</Badge>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
