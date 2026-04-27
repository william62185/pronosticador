import { notFound } from "next/navigation"
import Link from "next/link"
import { MatchHeader } from "@/components/match/MatchHeader"
import { PredictionBar } from "@/components/dashboard/PredictionBar"
import { OddsComparison } from "@/components/match/OddsComparison"
import { StatsGrid } from "@/components/match/StatsGrid"
import { MarketsTable } from "@/components/match/MarketsTable"
import { AnalysisText } from "@/components/match/AnalysisText"
import { Button } from "@/components/ui/button"
import { ChevronLeft } from "lucide-react"
import type { MatchStatus, Confidence, MatchOdds } from "@/types"

async function getMatchAnalysis(id: string) {
  const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"
  const res = await fetch(`${base}/api/match/${id}`, { cache: "no-store" })
  if (!res.ok) return null
  return res.json()
}

export default async function PartidoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const data = await getMatchAnalysis(id)

  if (!data) notFound()

  const prediction = data.prediction
  const odds: MatchOdds = data.odds ?? null

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Link href="/">
        <Button variant="ghost" size="sm">
          <ChevronLeft className="h-4 w-4 mr-1" />
          Volver al dashboard
        </Button>
      </Link>

      <MatchHeader
        homeTeam={data.homeTeam}
        awayTeam={data.awayTeam}
        league={data.league}
        matchDate={new Date(data.matchDate)}
        status={data.status as MatchStatus}
        homeScore={data.homeScore}
        awayScore={data.awayScore}
      />

      {prediction && (
        <>
          <div className="bg-card border rounded-lg p-6">
            <h2 className="font-semibold mb-4 text-sm text-muted-foreground uppercase tracking-wide">
              Probabilidades 1X2
            </h2>
            <PredictionBar
              homeProb={prediction.homeWinProb}
              drawProb={prediction.drawProb}
              awayProb={prediction.awayWinProb}
              homeTeam={data.homeTeam}
              awayTeam={data.awayTeam}
            />
          </div>

          <OddsComparison
            prediction={prediction}
            odds={odds}
            homeTeam={data.homeTeam}
            awayTeam={data.awayTeam}
          />

          <StatsGrid
            homeTeam={data.homeTeam}
            awayTeam={data.awayTeam}
            homeStats={data.homeStats}
            awayStats={data.awayStats}
            h2h={data.h2h ?? []}
          />

          <MarketsTable prediction={prediction} odds={odds} />

          <AnalysisText
            recommendation={prediction.recommendation}
            confidence={prediction.confidence as Confidence}
            reasoning={prediction.reasoning}
          />
        </>
      )}
    </div>
  )
}
