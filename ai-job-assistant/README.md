# JobRadar AI

JobRadar AI 是一个面向高校、就业办和培训机构的招聘信息整理、学生简历分析和岗位匹配 SaaS。当前项目处于迁移期：**Next.js + Supabase 是主线和 Vercel 部署目标**，旧版 **Vite + React** 继续保留为兼容入口。

## 当前状态

- Next.js App Router 已作为默认开发、构建和测试入口。
- Vite SPA 仍可独立运行，用于迁移期对照和兼容。
- 新增机构多租户模型：`organizations`、`organization_members`、`organization_plans`、`organization_invites`、`audit_logs`。
- 核心业务数据按 `organization_id` 隔离，角色模型为平台管理员、机构管理员、学生。
- 数据层支持三种模式：
  - `demo`：默认 fallback，无需密钥即可打开页面和跑测试。
  - `supabase`：连接 Supabase Auth/PostgreSQL/Storage，作为生产模式。
  - `legacy`：通过旧 Express + SQLite API 做本地兼容。
- 岗位导入、简历保存、分析记录、usage logs 和审计日志已接入统一 server actions；demo 模式作为本地 fallback。

## 常用命令

```bash
pnpm install

# Next 主线
pnpm dev
pnpm build
pnpm start

# Vite 兼容入口
pnpm dev:vite
pnpm build:vite
pnpm preview:vite

# 旧 Express/SQLite API
pnpm dev:api
pnpm dev:all

# 检查与测试
pnpm lint
pnpm typecheck
pnpm test
pnpm test:vite
```

## 环境变量

Next/Supabase：

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

数据模式：

```env
NEXT_PUBLIC_APP_ENV=development
# 可选：demo | supabase | legacy
NEXT_PUBLIC_DATA_MODE=demo
DEFAULT_ORGANIZATION_PLAN=trial
```

Legacy API：

```env
LEGACY_API_URL=http://localhost:8787
SQLITE_DB_PATH=./data/jobradar.sqlite
ANTHROPIC_API_KEY=sk-ant-api03-your-key
ANTHROPIC_MODEL=claude-sonnet-4-6
```

未设置 Supabase 密钥时，Next 会自动进入 demo 模式，核心页面使用演示机构数据，不会写入真实数据库。`NEXT_PUBLIC_APP_ENV=production` 时必须使用 `NEXT_PUBLIC_DATA_MODE=supabase` 和有效 Supabase 密钥，否则构建/启动会失败。

## 路由

Next 主线路由：

- `/home`：公开首页
- `/onboarding`：创建/加入机构
- `/auth/login`、`/auth/register`：登录和注册
- `/dashboard`：仪表盘
- `/jobs`：岗位库
- `/import`：导入岗位
- `/board`：投递看板
- `/workspace`：简历分析工作台
- `/history`：分析历史
- `/admin`：机构概览
- `/admin/organizations`：机构管理
- `/admin/students`：学生管理
- `/admin/usage`：使用量与配额
- `/admin/users`、`/admin/resumes`、`/admin/jobs`：兼容管理视图

Vite 兼容入口保留旧 SPA 路由，例如 `/login`、`/register`、`/jobs` 等，但不作为默认部署目标。

## Supabase 初始化

1. 在 Supabase 创建项目。
2. 打开 SQL Editor，按顺序执行 `supabase/migrations/0000_combined.sql` 到 `0007_organizations_multitenancy.sql`。
3. 创建私有 Storage Bucket：`resumes`。
4. 配置 `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY` 和需要管理后台完整查询时的 `SUPABASE_SERVICE_ROLE_KEY`。

## 开发约定

- 新功能优先写到 Next App Router。
- Vite 版本仅做迁移期兼容，不继续扩展新功能。
- 页面不要直接硬编码业务数据，统一通过 `src/lib/data` 读取。
- 所有写入必须通过 `src/lib/data/actions.ts`，并校验当前机构成员身份。
- 无密钥本地开发必须能运行 demo 模式。
- 生产部署优先使用 Next + Vercel + Supabase。
