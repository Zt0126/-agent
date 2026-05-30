import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { listJobs } from "@/lib/data"

const STATUS_MAP: Record<string, string> = {
  not_applied: "未投递",
  applied: "已投递",
  interviewing: "面试中",
  rejected: "已淘汰",
  offered: "已录用",
  archived: "已归档",
}

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  not_applied: "secondary",
  applied: "default",
  interviewing: "default",
  rejected: "destructive",
  offered: "outline",
  archived: "outline",
}

export default async function AdminJobsPage() {
  const jobs = await listJobs()
  const hiringCount = jobs.filter((j) => j.hiring_status === "hiring").length
  const pausedCount = jobs.filter((j) => j.hiring_status === "paused").length

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Job Records</p>
        <h1 className="mt-2 text-2xl font-bold text-foreground">岗位信息</h1>
        <p className="mt-1 text-sm text-muted-foreground">查看机构岗位招聘状态、来源和投递情况，用于就业机会运营。</p>
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500">全部岗位</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-slate-900">{jobs.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-emerald-600">在招</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-emerald-600">{hiringCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">停招</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-slate-400">{pausedCount}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>全部岗位</CardTitle>
          <CardDescription>{jobs.length} 个岗位记录</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs font-bold uppercase text-slate-500">
                  <th className="pb-3 pr-4">岗位</th>
                  <th className="pb-3 pr-4">公司/城市</th>
                  <th className="pb-3 pr-4">薪资</th>
                  <th className="pb-3 pr-4">招聘状态</th>
                  <th className="pb-3 pr-4">投递状态</th>
                  <th className="pb-3 pr-4">来源</th>
                  <th className="pb-3">录入时间</th>
                </tr>
              </thead>
              <tbody className="text-slate-700">
                {jobs.map((job) => (
                  <tr key={job.id} className="border-b">
                    <td className="py-3 pr-4 font-medium text-slate-900">{job.title}</td>
                    <td className="py-3 pr-4 text-slate-500">{job.company} · {job.city || "不限城市"}</td>
                    <td className="py-3 pr-4 text-slate-500">{job.salary || "薪资面议"}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={job.hiring_status === "hiring" ? "default" : "secondary"} className="text-xs">
                        {job.hiring_status === "hiring" ? "在招" : "停招"}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={STATUS_VARIANT[job.status] ?? "secondary"} className="text-xs">
                        {STATUS_MAP[job.status] ?? job.status}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-slate-500">{job.source}</td>
                    <td className="py-3 text-slate-500">{new Date(job.created_at).toLocaleDateString("zh-CN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
