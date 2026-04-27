import { MatchCard } from "./MatchCard"
import { Separator } from "@/components/ui/separator"
import { LEAGUE_NAMES, LEAGUE_FLAGS } from "@/types"
import type { MatchWithPrediction, LeagueCode } from "@/types"

interface MatchGridProps {
  matches: MatchWithPrediction[]
  leagueFilter?: string
}

export function MatchGrid({ matches, leagueFilter = "ALL" }: MatchGridProps) {
  const filtered =
    leagueFilter === "ALL" ? matches : matches.filter((m) => m.league === leagueFilter)

  if (filtered.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <p className="text-lg">No hay partidos disponibles hoy</p>
        <p className="text-sm mt-1">Prueba a refrescar los datos o selecciona otra liga</p>
      </div>
    )
  }

  const byLeague = filtered.reduce<Record<string, MatchWithPrediction[]>>((acc, m) => {
    if (!acc[m.league]) acc[m.league] = []
    acc[m.league].push(m)
    return acc
  }, {})

  const leagueOrder: LeagueCode[] = ["PL", "PD", "SA", "BL1", "FL1"]
  const orderedLeagues = leagueOrder.filter((l) => byLeague[l])

  return (
    <div className="space-y-8">
      {orderedLeagues.map((league) => (
        <div key={league}>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg">{LEAGUE_FLAGS[league as LeagueCode]}</span>
            <h2 className="font-semibold text-base">{LEAGUE_NAMES[league as LeagueCode]}</h2>
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground">
              {byLeague[league].length} partido{byLeague[league].length !== 1 ? "s" : ""}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {byLeague[league].map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
