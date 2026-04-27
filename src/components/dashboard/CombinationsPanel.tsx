import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import type { CombinationData } from "@/types"

interface CombinationsPanelProps {
  combinations: CombinationData[]
}

export function CombinationsPanel({ combinations }: CombinationsPanelProps) {
  if (combinations.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Combinadas del día</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No hay combinadas disponibles aún.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="font-semibold text-base">Combinadas del día</h2>
      {combinations.map((combo, i) => (
        <Card key={combo.id}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm capitalize">
                {i === 0 ? "Conservadora" : i === 1 ? "Equilibrada" : "Arriesgada"}
              </CardTitle>
              <div className="flex items-center gap-1">
                <Badge variant={combo.confidence === "ALTA" ? "success" : "warning"}>
                  {combo.confidence}
                </Badge>
                <span className="font-bold text-green-600 text-sm">x{combo.estimatedOdds}</span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {combo.picks.map((pick, j) => (
              <div key={j}>
                {j > 0 && <Separator className="my-1" />}
                <div className="text-xs space-y-0.5">
                  <div className="font-medium">
                    {pick.homeTeam} vs {pick.awayTeam}
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge variant="outline" className="text-[10px]">
                      {pick.recommendation}
                    </Badge>
                    <span className="text-muted-foreground">cuota ~{pick.odds}</span>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
