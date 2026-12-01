import DashboardLayout from '../../components/DashboardLayout'
import NotificationPanel from '../../components/NotificationPanel'
import { PageHeader } from '../../components/DashboardParts'

export default function Notifications({ role = 'worker' }) {
  return (
    <DashboardLayout
      role={role}
      title="Notifications"
      subtitle="Application, hiring, booking, payment and message updates."
    >
      <PageHeader
        eyebrow="Updates"
        title="All notifications"
        description="Newest updates appear first, straight from your activity feed."
      />
      <NotificationPanel />
    </DashboardLayout>
  )
}
