import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Confidence } from "@/types"

interface AnalysisTextProps {
  recommendation: string
  confidence: Confidence
  reasoning: string
}

function confidenceVariant(conf: Confidence) {
  if (conf === "ALTA") return "success"
  if (conf === "MEDIA") return "warning"
  return "secondary"
}

export function AnalysisText({ recommendation, confidence, reasoning }: AnalysisTextProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Análisis IA</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={confidenceVariant(confidence) as "success" | "warning" | "secondary"}>
              {confidence}
            </Badge>
            <Badge variant="outline">{recommendation}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-relaxed text-muted-foreground">{reasoning}</p>
        <p className="text-xs text-muted-foreground mt-4 italic">
          Análisis generado por Groq AI (qwen/qwen3-32b). Solo para entretenimiento.
        </p>
      </CardContent>
    </Card>
  )
}
