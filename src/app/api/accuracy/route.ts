import { NextResponse } from "next/server"
import { getAccuracyStats } from "@/lib/results"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const stats = await getAccuracyStats()
    return NextResponse.json(stats)
  } catch (err) {
    console.error("GET /api/accuracy error:", err)
    return NextResponse.json({ error: "Error fetching accuracy" }, { status: 500 })
  }
}
