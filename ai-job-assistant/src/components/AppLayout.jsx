import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  ClipboardList,
  Columns3,
  Database,
  FileText,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

const userNavItems = [
  { path: '/dashboard', label: '工作台', icon: LayoutDashboard },
  { path: '/jobs', label: '岗位库', icon: Database },
  { path: '/applications', label: '投递看板', icon: Columns3 },
  { path: '/workspace', label: '简历分析', icon: FileText },
]

const publicNavItems = [
  { path: '/', label: '首页', icon: LayoutDashboard },
  { path: '/cases', label: '案例', icon: ClipboardList },
]

function AppLayout() {
  const { user, profile, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const navItems = user ? userNavItems : publicNavItems

  async function handleSignOut() {
    await signOut()
    setMenuOpen(false)
    navigate('/')
  }

  return (
    <div className="min-h-screen text-slate-950">
      <header className="sticky top-0 z-40 border-b border-white/70 bg-white/80 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-gradient-to-br from-slate-950 via-blue-950 to-cyan-700 text-sm font-black text-white shadow-lg shadow-blue-950/20">
              JR
            </span>
            <span className="leading-tight">
              <strong className="block text-sm font-black text-slate-950 sm:text-base">
                JobRadar AI
              </strong>
              <span className="hidden text-xs font-medium text-slate-500 sm:block">
                招聘信息智能雷达
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 rounded-lg border border-slate-200/80 bg-slate-100/70 p-1 md:flex">
            {navItems.map((item) => (
              <NavItem key={item.path} {...item} />
            ))}
            {isAdmin && (
              <NavItem path="/admin" label="管理" icon={Shield} />
            )}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                  aria-label="用户菜单"
                  aria-expanded={menuOpen}
                >
                  <div className="grid size-6 place-items-center rounded-full bg-blue-100 text-xs font-black text-blue-700">
                    {(profile?.display_name || user.email?.[0] || 'U').charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline">{profile?.display_name || user.email?.split('@')[0]}</span>
                  <ChevronDown size={14} />
                </button>

                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10">
                      <div className="border-b border-slate-100 px-3 py-2">
                        <div className="text-sm font-bold text-slate-900">
                          {profile?.display_name || '用户'}
                        </div>
                        <div className="text-xs text-slate-400">{user.email}</div>
                      </div>
                      <div className="mt-1">
                        <button
                          onClick={() => { navigate('/settings'); setMenuOpen(false) }}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                        >
                          <Settings size={16} />
                          个人设置
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => { navigate('/admin'); setMenuOpen(false) }}
                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-bold text-violet-600 transition hover:bg-violet-50"
                          >
                            <Shield size={16} />
                            管理后台
                          </button>
                        )}
                        <button
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-bold text-red-600 transition hover:bg-red-50"
                        >
                          <LogOut size={16} />
                          退出登录
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  登录
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950"
                >
                  注册
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="grid size-10 place-items-center rounded-lg border border-slate-200 bg-white md:hidden"
              aria-label={mobileOpen ? '关闭菜单' : '打开菜单'}
              aria-expanded={mobileOpen}
            >
              <span className="text-sm font-black text-slate-600">
                {mobileOpen ? '✕' : '☰'}
              </span>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="flex flex-col gap-1 border-t border-slate-100 bg-white/90 px-3 py-2 md:hidden">
            {user ? (
              <>
                {userNavItems.map((item) => (
                  <MobileNavItem key={item.path} {...item} onClick={() => setMobileOpen(false)} />
                ))}
                {isAdmin && (
                  <MobileNavItem path="/admin" label="管理后台" icon={Shield} onClick={() => setMobileOpen(false)} />
                )}
                <hr className="my-1 border-slate-100" />
                <MobileNavItem path="/settings" label="个人设置" icon={Settings} onClick={() => setMobileOpen(false)} />
              </>
            ) : (
              publicNavItems.map((item) => (
                <MobileNavItem key={item.path} {...item} onClick={() => setMobileOpen(false)} />
              ))
            )}
          </nav>
        )}
      </header>

      <Outlet />
    </div>
  )
}

function NavItem({ path, label, icon: Icon, compact = false }) {
  return (
    <NavLink
      to={path}
      end={path === '/' || path === '/dashboard' || path === '/admin'}
      className={({ isActive }) =>
        [
          'flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-bold transition',
          isActive
            ? 'bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/70'
            : 'text-slate-500 hover:bg-white/70 hover:text-slate-900',
          compact ? 'border border-slate-200 bg-slate-50' : '',
        ].join(' ')
      }
    >
      <Icon size={16} />
      {label}
    </NavLink>
  )
}

function MobileNavItem({ path, label, icon: Icon, onClick }) {
  return (
    <NavLink
      to={path}
      end={path === '/' || path === '/dashboard'}
      onClick={onClick}
      className={({ isActive }) =>
        [
          'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold transition',
          isActive
            ? 'bg-blue-50 text-blue-700'
            : 'text-slate-600 hover:bg-slate-50',
        ].join(' ')
      }
    >
      <Icon size={18} />
      {label}
    </NavLink>
  )
}

export default AppLayout
