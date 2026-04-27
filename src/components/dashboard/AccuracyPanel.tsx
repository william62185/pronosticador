import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface AccuracyStats {
  total: number
  correct: number
  rate: number | null
  byMarket: { market: string; total: number; correct: number }[]
}

interface AccuracyPanelProps {
  stats: AccuracyStats
}

export function AccuracyPanel({ stats }: AccuracyPanelProps) {
  if (stats.total === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Precisión del modelo</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            Sin datos aún. Los resultados aparecerán cuando terminen los partidos.
          </p>
        </CardContent>
      </Card>
    )
  }

  const rateColor =
    stats.rate === null ? "secondary"
    : stats.rate >= 60 ? "success"
    : stats.rate >= 45 ? "warning"
    : "destructive"

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Precisión del modelo</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div className="text-3xl font-bold">
            {stats.rate !== null ? `${stats.rate}%` : "—"}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {stats.correct} / {stats.total} últimos 30 días
          </div>
        </div>

        <div className="space-y-2">
          {stats.byMarket.map((m) => {
            const rate = Math.round((m.correct / m.total) * 100)
            return (
              <div key={m.market} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{m.market}</span>
                <div className="flex items-center gap-2">
                  <div className="w-20 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-full bg-blue-400 rounded-full"
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                  <Badge variant={rateColor as "success" | "warning" | "destructive" | "secondary"} className="text-[10px] w-10 justify-center">
                    {rate}%
                  </Badge>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
