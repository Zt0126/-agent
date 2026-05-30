import { listAnalyses, listJobs, listResumes } from "@/lib/data"

export default async function DashboardPage() {
  const [jobs, resumes, analyses] = await Promise.all([listJobs(), listResumes(), listAnalyses()])
  const today = new Date().toISOString().slice(0, 10)
  const stats = [
    { label: "今日新增岗位", value: jobs.filter((job) => job.created_at.startsWith(today)).length, hint: "机构岗位库新增" },
    { label: "高匹配岗位", value: jobs.filter((job) => job.match_score >= 75).length, hint: "匹配度 75 分以上" },
    { label: "已投递", value: jobs.filter((job) => job.status !== "not_applied" && job.status !== "archived").length, hint: "投递看板进度" },
    { label: "收藏岗位", value: jobs.filter((job) => job.is_favorite).length, hint: "重点跟进机会" },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">仪表盘</h1>
      <p className="mt-2 text-muted-foreground">欢迎回来，这里是你的求职进度概览。</p>
      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, hint }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-3xl font-bold text-foreground">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground/60">{hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold text-foreground">最近岗位</h2>
          <div className="mt-4 grid gap-3">
            {jobs.slice(0, 4).map((job) => (
              <div key={job.id} className="rounded-lg bg-secondary px-4 py-3">
                <p className="font-bold text-foreground">{job.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{job.company} · {job.city || "不限城市"} · {job.match_score} 分</p>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold text-foreground">数据概况</h2>
          <div className="mt-4 grid gap-3 text-sm text-muted-foreground">
            <p>简历文件：{resumes.length} 份</p>
            <p>分析报告：{analyses.length} 份</p>
            <p>最近一次分析：{analyses[0]?.target_role || "暂无"}</p>
          </div>
        </section>
      </div>
    </div>
  )
}
