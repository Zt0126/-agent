import { listFavoriteJobs } from "@/lib/data"
import FavoritesClient from "./FavoritesClient"

export default async function FavoritesPage() {
  const jobs = await listFavoriteJobs()
  return <FavoritesClient initialJobs={jobs} />
}
