import { NextResponse } from "next/server"
import { getCombinations } from "@/lib/cache"
import type { CombinationData } from "@/types"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const today = new Date().toISOString().split("T")[0]
    const raw = await getCombinations(today)

    const combos: CombinationData[] = raw.map((c) => ({
      id: c.id,
      date: c.date,
      picks: JSON.parse(c.picks),
      estimatedOdds: c.estimatedOdds,
      confidence: c.confidence as "ALTA" | "MEDIA",
      reasoning: c.reasoning,
      generatedAt: c.generatedAt,
    }))

    return NextResponse.json(combos)
  } catch (err) {
    console.error("GET /api/combinadas error:", err)
    return NextResponse.json({ error: "Error fetching combinations" }, { status: 500 })
  }
}
