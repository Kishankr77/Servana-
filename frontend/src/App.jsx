import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'

import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import Landing from './pages/public/Landing'
import Login from './pages/public/Login'
import Registration from './pages/public/Registration'
import EmployerSignup from './pages/public/EmployerSignup'
import WorkerSignup from './pages/public/WorkerSignup'
import EmployerDashboard from './pages/employer/Dashboard'
import FindWorker from './pages/employer/FindWorker'
import PostJob from './pages/employer/PostJob'
import MyJobs from './pages/employer/MyJobs'
import EmployerApplications from './pages/employer/Applications'
import DirectHiring from './pages/employer/DirectHiring'
import HiredWorkers from './pages/employer/HiredWorkers'
import ServiceBookings from './pages/employer/ServiceBookings'
import WorkerDashboard from './pages/worker/Dashboard'
import FindWork from './pages/worker/FindWork'
import WorkerApplications from './pages/worker/Applications'
import HiringRequests from './pages/worker/HiringRequests'
import MyWork from './pages/worker/MyWork'
import SavedJobs from './pages/worker/SavedJobs'
import Reviews from './pages/worker/Reviews'
import Notifications from './pages/dashboard/Notifications'
import Messages from './pages/dashboard/Messages'
import Services from './pages/dashboard/Services'
import Rentals from './pages/dashboard/Rentals'
import Payments from './pages/dashboard/Payments'
import ProfileSettings from './pages/dashboard/ProfileSettings'

function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const fragment = hash.slice(1)
      let id = fragment
      try {
        id = decodeURIComponent(fragment)
      } catch {
        // Invalid percent escapes can still be part of an element ID.
      }
      const target = document.getElementById(id)
      if (target) {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname, hash])

  return null
}

function guarded(element, roles) {
  return <ProtectedRoute roles={roles}>{element}</ProtectedRoute>
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollManager />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Registration />} />
          <Route path="/register/employer" element={<EmployerSignup />} />
          <Route path="/register/employee" element={<WorkerSignup />} />

          <Route
            path="/employer/dashboard"
            element={guarded(<EmployerDashboard />, ['EMPLOYER'])}
          />
          <Route
            path="/employer/post-job"
            element={guarded(<PostJob />, ['EMPLOYER'])}
          />
          <Route
            path="/employer/find-workers"
            element={guarded(<FindWorker />, ['EMPLOYER'])}
          />
          <Route
            path="/employer/direct-hiring"
            element={guarded(<DirectHiring />, ['EMPLOYER'])}
          />
          <Route path="/employer/jobs" element={guarded(<MyJobs />, ['EMPLOYER'])} />
          <Route
            path="/employer/applications"
            element={guarded(<EmployerApplications />, ['EMPLOYER'])}
          />
          <Route
            path="/employer/hired-workers"
            element={guarded(<HiredWorkers />, ['EMPLOYER'])}
          />
          <Route
            path="/employer/service-bookings"
            element={guarded(<ServiceBookings />, ['EMPLOYER'])}
          />
          <Route
            path="/employer/services"
            element={guarded(<Services role="employer" />, ['EMPLOYER'])}
          />
          <Route
            path="/employer/rentals"
            element={guarded(<Rentals role="employer" />, ['EMPLOYER'])}
          />
          <Route
            path="/employer/payments"
            element={guarded(<Payments role="employer" />, ['EMPLOYER'])}
          />
          <Route
            path="/employer/messages"
            element={guarded(<Messages role="employer" />, ['EMPLOYER'])}
          />
          <Route
            path="/employer/notifications"
            element={guarded(<Notifications role="employer" />, ['EMPLOYER'])}
          />
          <Route
            path="/employer/profile"
            element={guarded(<ProfileSettings role="employer" />, ['EMPLOYER'])}
          />

          <Route
            path="/worker/dashboard"
            element={guarded(<WorkerDashboard />, ['EMPLOYEE'])}
          />
          <Route path="/worker/find-work" element={guarded(<FindWork />, ['EMPLOYEE'])} />
          <Route
            path="/worker/applications"
            element={guarded(<WorkerApplications />, ['EMPLOYEE'])}
          />
          <Route
            path="/worker/hiring-requests"
            element={guarded(<HiringRequests />, ['EMPLOYEE'])}
          />
          <Route path="/worker/my-work" element={guarded(<MyWork />, ['EMPLOYEE'])} />
          <Route path="/worker/saved-jobs" element={guarded(<SavedJobs />, ['EMPLOYEE'])} />
          <Route
            path="/worker/services"
            element={guarded(<Services role="worker" />, ['EMPLOYEE'])}
          />
          <Route
            path="/worker/rentals"
            element={guarded(<Rentals role="worker" />, ['EMPLOYEE'])}
          />
          <Route
            path="/worker/payments"
            element={guarded(<Payments role="worker" />, ['EMPLOYEE'])}
          />
          <Route path="/worker/messages" element={guarded(<Messages role="worker" />, ['EMPLOYEE'])} />
          <Route path="/worker/reviews" element={guarded(<Reviews />, ['EMPLOYEE'])} />
          <Route
            path="/worker/profile"
            element={guarded(<ProfileSettings role="worker" />, ['EMPLOYEE'])}
          />
          <Route
            path="/worker/availability"
            element={
              guarded(<ProfileSettings role="worker" focus="availability" />, ['EMPLOYEE'])
            }
          />
          <Route
            path="/worker/notifications"
            element={guarded(<Notifications role="worker" />, ['EMPLOYEE'])}
          />

          <Route path="*" element={<Landing />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
