import { listJobs } from "@/lib/data"
import PositionsClient from "./PositionsClient"

export default async function PositionsPage() {
  const jobs = await listJobs()
  return <PositionsClient initialJobs={jobs} />
}
