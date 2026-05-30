import { NextRequest, NextResponse } from "next/server"
import { refreshJobListings } from "@/lib/data"

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization")
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // In production, fetch job data from configured external sources
    // For now, this endpoint expects jobs to be POSTed separately or sourced from an API
    const result = await refreshJobListings([])
    return NextResponse.json({
      success: true,
      ...result,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 },
    )
  }
}
