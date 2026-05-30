import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { listOrganizationMembers } from "@/lib/data"

export default async function AdminStudentsPage() {
  const members = await listOrganizationMembers()
  const students = members.filter((member) => member.role === "student")

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Students</p>
        <h1 className="mt-2 text-2xl font-bold text-foreground">学生管理</h1>
        <p className="mt-1 text-sm text-muted-foreground">查看本机构学生成员，后续可扩展班级和导师分配。</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>学生列表</CardTitle>
          <CardDescription>{students.length} 位学生</CardDescription>
        </CardHeader>
        <CardContent>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs font-bold uppercase text-slate-500">
                <th className="pb-3 pr-4">学生</th>
                <th className="pb-3 pr-4">邮箱</th>
                <th className="pb-3 pr-4">状态</th>
                <th className="pb-3">加入时间</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id} className="border-b">
                  <td className="py-3 pr-4 font-bold text-slate-900">{student.display_name || "未命名学生"}</td>
                  <td className="py-3 pr-4 text-slate-500">{student.email}</td>
                  <td className="py-3 pr-4"><Badge variant="secondary">{student.status}</Badge></td>
                  <td className="py-3 text-slate-500">{new Date(student.created_at).toLocaleDateString("zh-CN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
