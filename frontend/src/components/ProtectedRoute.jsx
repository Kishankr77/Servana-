import { Loader2 } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'

export function homePathForRole(role) {
  return role === 'EMPLOYER' ? '/employer/dashboard' : '/worker/dashboard'
}

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cloud">
        <div role="status" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-soft">
          <Loader2 aria-hidden="true" className="h-5 w-5 text-teal-600 motion-safe:animate-spin" />
          <span className="text-sm font-semibold text-navy-800">Checking your session…</span>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homePathForRole(user.role)} replace />
  }

  return children
}
