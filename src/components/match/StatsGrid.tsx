import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { TeamForm, H2HResult } from "@/types"

interface StatsGridProps {
  homeTeam: string
  awayTeam: string
  homeStats: TeamForm | null
  awayStats: TeamForm | null
  h2h: H2HResult[]
}

function FormBadge({ result }: { result: "W" | "D" | "L" }) {
  const colors = { W: "bg-green-500", D: "bg-yellow-400", L: "bg-red-500" }
  return (
    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-white text-xs font-bold ${colors[result]}`}>
      {result}
    </span>
  )
}

export function StatsGrid({ homeTeam, awayTeam, homeStats, awayStats, h2h }: StatsGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Forma reciente — {homeTeam}</CardTitle>
        </CardHeader>
        <CardContent>
          {homeStats ? (
            <div className="space-y-2">
              <div className="flex gap-1">
                {homeStats.lastFive.map((r, i) => <FormBadge key={i} result={r} />)}
              </div>
              <div className="text-xs text-muted-foreground space-y-1">
                <div>Goles en casa/partido: <span className="font-medium">{homeStats.homeGoalsAvg}</span></div>
                <div>Goles fuera/partido: <span className="font-medium">{homeStats.awayGoalsAvg}</span></div>
                <div>Goles encajados/partido: <span className="font-medium">{homeStats.goalsAgainstAvg}</span></div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Sin datos</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">H2H — Últimos enfrentamientos</CardTitle>
        </CardHeader>
        <CardContent>
          {h2h.length > 0 ? (
            <div className="space-y-1">
              {h2h.map((m, i) => (
                <div key={i} className="text-xs flex justify-between">
                  <span className="truncate flex-1">{m.homeTeam}</span>
                  <span className="font-mono font-bold mx-2">{m.homeScore}-{m.awayScore}</span>
                  <span className="truncate flex-1 text-right">{m.awayTeam}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Sin historial H2H</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Forma reciente — {awayTeam}</CardTitle>
        </CardHeader>
        <CardContent>
          {awayStats ? (
            <div className="space-y-2">
              <div className="flex gap-1">
                {awayStats.lastFive.map((r, i) => <FormBadge key={i} result={r} />)}
              </div>
              <div className="text-xs text-muted-foreground space-y-1">
                <div>Goles en casa/partido: <span className="font-medium">{awayStats.homeGoalsAvg}</span></div>
                <div>Goles fuera/partido: <span className="font-medium">{awayStats.awayGoalsAvg}</span></div>
                <div>Goles encajados/partido: <span className="font-medium">{awayStats.goalsAgainstAvg}</span></div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Sin datos</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
