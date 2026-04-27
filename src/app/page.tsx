import { Suspense } from "react"
import { LeagueFilter } from "@/components/dashboard/LeagueFilter"
import { MatchGrid } from "@/components/dashboard/MatchGrid"
import { CombinationsPanel } from "@/components/dashboard/CombinationsPanel"
import { AccuracyPanel } from "@/components/dashboard/AccuracyPanel"
import { Skeleton } from "@/components/ui/skeleton"
import type { MatchWithPrediction, CombinationData } from "@/types"

async function getMatches(): Promise<MatchWithPrediction[]> {
  try {
    const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"
    const res = await fetch(`${base}/api/matches`, { cache: "no-store" })
    if (!res.ok) return []
    return res.json()
  } catch {
    return []
  }
}

async function getAccuracy() {
  try {
    const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"
    const res = await fetch(`${base}/api/accuracy`, { cache: "no-store" })
    if (!res.ok) return { total: 0, correct: 0, rate: null, byDay: [], byMarket: [] }
    return res.json()
  } catch {
    return { total: 0, correct: 0, rate: null, byDay: [], byMarket: [] }
  }
}

async function getCombinations(): Promise<CombinationData[]> {
  try {
    const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"
    const res = await fetch(`${base}/api/combinadas`, { cache: "no-store" })
    if (!res.ok) return []
    return res.json()
  } catch {
    return []
  }
}

function MatchesSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-48 rounded-lg" />
      ))}
    </div>
  )
}

async function DashboardContent({ leagueFilter }: { leagueFilter: string }) {
  const [matches, combinations, accuracy] = await Promise.all([
    getMatches(),
    getCombinations(),
    getAccuracy(),
  ])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <div className="lg:col-span-3">
        <MatchGrid matches={matches} leagueFilter={leagueFilter} />
      </div>
      <div className="space-y-4">
        <AccuracyPanel stats={accuracy} />
        <CombinationsPanel combinations={combinations} />
      </div>
    </div>
  )
}

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ liga?: string }>
}) {
  const params = await searchParams
  const leagueFilter = params.liga ?? "ALL"

  return (
    <div className="space-y-6">
      <Suspense>
        <LeagueFilter />
      </Suspense>

      <Suspense fallback={<MatchesSkeleton />}>
        <DashboardContent leagueFilter={leagueFilter} />
      </Suspense>
    </div>
  )
}
