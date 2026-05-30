import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import AdminRoute from './components/AdminRoute'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import PageLoader from './components/PageLoader'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const LandingPage = lazy(() => import('./pages/LandingPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const CasesPage = lazy(() => import('./pages/CasesPage'))
const CaseStudyPage = lazy(() => import('./pages/CaseStudyPage'))
const ApplicationBoardPage = lazy(() => import('./pages/ApplicationBoardPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const ImportJobsPage = lazy(() => import('./pages/ImportJobsPage'))
const JobDetailPage = lazy(() => import('./pages/JobDetailPage'))
const JobsPage = lazy(() => import('./pages/JobsPage'))
const ResumesPage = lazy(() => import('./pages/ResumesPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const WorkspacePage = lazy(() => import('./pages/WorkspacePage'))
const AdminAnalytics = lazy(() => import('./pages/admin/AdminAnalytics'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminJobs = lazy(() => import('./pages/admin/AdminJobs'))
const AdminResumes = lazy(() => import('./pages/admin/AdminResumes'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        <Route element={<AppLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="cases" element={<CasesPage />} />
          <Route path="case-study" element={<CaseStudyPage />} />

          <Route path="dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="resumes" element={<ProtectedRoute><ResumesPage /></ProtectedRoute>} />
          <Route path="jobs" element={<ProtectedRoute><JobsPage /></ProtectedRoute>} />
          <Route path="jobs/:id" element={<ProtectedRoute><JobDetailPage /></ProtectedRoute>} />
          <Route path="jobs/import" element={<ProtectedRoute><ImportJobsPage /></ProtectedRoute>} />
          <Route path="applications" element={<ProtectedRoute><ApplicationBoardPage /></ProtectedRoute>} />
          <Route path="history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
          <Route path="history/:id" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
          <Route path="workspace" element={<ProtectedRoute><WorkspacePage /></ProtectedRoute>} />
          <Route path="settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

          <Route path="admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
          <Route path="admin/resumes" element={<AdminRoute><AdminResumes /></AdminRoute>} />
          <Route path="admin/jobs" element={<AdminRoute><AdminJobs /></AdminRoute>} />
          <Route path="admin/analytics" element={<AdminRoute><AdminAnalytics /></AdminRoute>} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

export default App
