import { Badge } from "@/components/ui/badge"
import { LEAGUE_NAMES, LEAGUE_FLAGS } from "@/types"
import type { LeagueCode, MatchStatus } from "@/types"

interface MatchHeaderProps {
  homeTeam: string
  awayTeam: string
  league: string
  matchDate: Date
  status: MatchStatus
  homeScore: number | null
  awayScore: number | null
}

function statusLabel(status: MatchStatus) {
  switch (status) {
    case "SCHEDULED": return { label: "Programado", color: "secondary" }
    case "IN_PLAY": return { label: "En juego", color: "destructive" }
    case "PAUSED": return { label: "Pausa", color: "warning" }
    case "FINISHED": return { label: "Finalizado", color: "outline" }
    default: return { label: status, color: "secondary" }
  }
}

export function MatchHeader({ homeTeam, awayTeam, league, matchDate, status, homeScore, awayScore }: MatchHeaderProps) {
  const st = statusLabel(status)

  return (
    <div className="text-center space-y-3 py-6">
      <div className="flex items-center justify-center gap-2">
        <Badge variant="outline">
          {LEAGUE_FLAGS[league as LeagueCode]} {LEAGUE_NAMES[league as LeagueCode]}
        </Badge>
        <Badge variant={st.color as "secondary" | "destructive" | "outline"}>
          {st.label}
        </Badge>
      </div>

      <div className="flex items-center justify-center gap-6">
        <h1 className="text-2xl font-bold text-right flex-1">{homeTeam}</h1>

        {status === "FINISHED" || status === "IN_PLAY" ? (
          <div className="text-3xl font-mono font-bold px-4">
            {homeScore ?? 0} - {awayScore ?? 0}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground px-4">
            {new Date(matchDate).toLocaleTimeString("es-ES", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Europe/Madrid",
            })}
          </div>
        )}

        <h1 className="text-2xl font-bold text-left flex-1">{awayTeam}</h1>
      </div>

      <p className="text-sm text-muted-foreground">
        {new Date(matchDate).toLocaleDateString("es-ES", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
      </p>
    </div>
  )
}
