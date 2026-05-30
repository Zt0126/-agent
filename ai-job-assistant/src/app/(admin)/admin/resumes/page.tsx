import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { listResumes } from "@/lib/data"
import { FileText } from "lucide-react"

function formatSize(bytes: number | null) {
  if (!bytes) return "-"
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export default async function AdminResumesPage() {
  const resumes = await listResumes()

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Resume Records</p>
        <h1 className="mt-2 text-2xl font-bold text-foreground">简历管理</h1>
        <p className="mt-1 text-sm text-muted-foreground">查看学生简历沉淀、上传时间和主简历使用情况。</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>全部简历</CardTitle>
          <CardDescription>{resumes.length} 份简历文件</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs font-bold uppercase text-slate-500">
                  <th className="pb-3 pr-4">文件名</th>
                  <th className="pb-3 pr-4">类型</th>
                  <th className="pb-3 pr-4">大小</th>
                  <th className="pb-3 pr-4">上传时间</th>
                </tr>
              </thead>
              <tbody className="text-slate-700">
                {resumes.map((resume) => (
                  <tr key={resume.id} className="border-b">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2 font-medium text-slate-900">
                        <FileText size={16} className="text-blue-500" />
                        {resume.file_name || "未命名简历"}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant="outline" className="text-xs">
                        {(resume.file_type || "text").toUpperCase()}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-slate-500">{formatSize(resume.file_size)}</td>
                    <td className="py-3 pr-4 text-slate-500">{new Date(resume.created_at).toLocaleDateString("zh-CN")}</td>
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
