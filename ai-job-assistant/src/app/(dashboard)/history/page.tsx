import { listAnalyses } from "@/lib/data"
import HistoryClient from "./HistoryClient"

export default async function HistoryPage() {
  const history = await listAnalyses()
  return <HistoryClient initialHistory={history} />
}
