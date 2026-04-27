import { NextResponse } from "next/server"
import { getCachedMatches, isRecent } from "@/lib/cache"
import { generatePredictions } from "@/lib/predictions"
import { generateCombinations } from "@/lib/combinations"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const today = new Date().toISOString().split("T")[0]

    const cached = await getCachedMatches(today)
    const hasFreshData =
      cached.length > 0 &&
      cached.some((m) => m.prediction !== null) &&
      cached.every((m) => !m.prediction || isRecent(m.prediction.generatedAt, 60))

    if (hasFreshData) {
      return NextResponse.json(cached)
    }

    const predictions = await generatePredictions(today)
    await generateCombinations(predictions)

    return NextResponse.json(predictions)
  } catch (err) {
    console.error("GET /api/matches error:", err)
    return NextResponse.json({ error: "Error fetching matches" }, { status: 500 })
  }
}
