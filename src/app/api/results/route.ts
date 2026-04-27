import { NextResponse } from "next/server"
import { checkResults } from "@/lib/results"

export const dynamic = "force-dynamic"

export async function POST() {
  try {
    const evaluated = await checkResults()
    return NextResponse.json({ ok: true, evaluated })
  } catch (err) {
    console.error("POST /api/results error:", err)
    return NextResponse.json({ error: "Error checking results" }, { status: 500 })
  }
}
