import { NextResponse } from "next/server"
import { analyzeResume } from "@/lib/services/ai"
import { getDataMode, getLegacyApiUrl } from "@/lib/data/mode"

export async function POST(request: Request) {
  const input = await request.json()

  if (getDataMode() === "legacy") {
    const response = await fetch(`${getLegacyApiUrl()}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
    const payload = await response.json().catch(() => ({}))
    return NextResponse.json(payload, { status: response.status })
  }

  return NextResponse.json({ data: analyzeResume(input) })
}
