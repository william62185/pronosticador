import { NextResponse } from "next/server"
import { prisma } from "@/lib/cache"
import { generatePredictions } from "@/lib/predictions"
import { generateCombinations } from "@/lib/combinations"

export const dynamic = "force-dynamic"

export async function POST() {
  try {
    const today = new Date().toISOString().split("T")[0]

    await prisma.prediction.deleteMany({
      where: {
        result: null,
        match: {
          status: { not: "FINISHED" },
          matchDate: {
            gte: new Date(`${today}T00:00:00.000Z`),
            lt: new Date(`${today}T23:59:59.999Z`),
          },
        },
      },
    })

    await prisma.apiCache.deleteMany({
      where: {
        cachedAt: { lt: new Date(Date.now() - 60 * 60 * 1000) },
      },
    })

    const predictions = await generatePredictions(today)
    const combinations = await generateCombinations(predictions)

    return NextResponse.json({ ok: true, matches: predictions.length, combinations: combinations.length })
  } catch (err) {
    console.error("POST /api/refresh error:", err)
    return NextResponse.json({ error: "Error refreshing data" }, { status: 500 })
  }
}
