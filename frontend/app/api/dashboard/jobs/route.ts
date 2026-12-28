import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { fetchJobs, createJob } from "@/lib/api-client"

export async function GET(request: NextRequest) {
  const cookieStore = await cookies()
  const token = cookieStore.get("nexus_token")?.value
  if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  const tenantId = request.nextUrl.searchParams.get("tenantId")
  try {
    const jobs = await fetchJobs(tenantId || undefined)
    return NextResponse.json(jobs)
  } catch (error) {
    console.error("Jobs fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch jobs" }, { status: 502 })
  }
}

export async function POST(request: NextRequest) {
  const cookieStore = await cookies()
  const token = cookieStore.get("nexus_token")?.value
  if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  const body = await request.json()
  try {
    const job = await createJob(body)
    return NextResponse.json(job, { status: 201 })
  } catch (error) {
    console.error("Job create error:", error)
    return NextResponse.json({ error: "Failed to create job" }, { status: 502 })
  }
}
