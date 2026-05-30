import { listJobApplications, listJobs, listResumes } from "@/lib/data"
import BoardClient from "./BoardClient"

export default async function BoardPage() {
  const [jobs, resumes, applications] = await Promise.all([
    listJobs(),
    listResumes(),
    listJobApplications(),
  ])
  return <BoardClient initialJobs={jobs} initialResumes={resumes} initialApplications={applications} />
}
