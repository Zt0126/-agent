import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { listAdminProfiles } from "@/lib/data"

export default async function AdminUsersPage() {
  const users = await listAdminProfiles()

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">User Management</p>
        <h1 className="mt-2 text-2xl font-bold text-foreground">用户管理</h1>
        <p className="mt-1 text-sm text-muted-foreground">查看平台注册用户和基础身份信息。</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>全部用户</CardTitle>
          <CardDescription>{users.length} 位注册用户</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs font-bold uppercase text-slate-500">
                  <th className="pb-3 pr-4">用户</th>
                  <th className="pb-3 pr-4">邮箱</th>
                  <th className="pb-3 pr-4">角色</th>
                  <th className="pb-3 pr-4">注册时间</th>
                </tr>
              </thead>
              <tbody className="text-slate-700">
                {users.map((user) => (
                  <tr key={user.id} className="border-b">
                    <td className="py-3 pr-4 font-medium text-slate-900">{user.display_name || "未命名用户"}</td>
                    <td className="py-3 pr-4 text-slate-500">{user.email}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={user.role === "admin" ? "default" : "secondary"} className="text-xs">
                        {user.role === "admin" ? "管理员" : "用户"}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-slate-500">{new Date(user.created_at).toLocaleDateString("zh-CN")}</td>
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
