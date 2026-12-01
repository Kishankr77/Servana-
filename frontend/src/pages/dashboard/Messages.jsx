import DashboardLayout from '../../components/DashboardLayout'
import MessagingPanel from '../../components/MessagingPanel'
import { PageHeader } from '../../components/DashboardParts'

export default function Messages({ role = 'worker' }) {
  return (
    <DashboardLayout
      role={role}
      title="Messages"
      subtitle="Private conversations with people you have already worked with."
    >
      <PageHeader
        eyebrow="Communication"
        title="Your inbox"
        description="Threads are only available after a real job, booking or rental interaction."
      />
      <MessagingPanel />
    </DashboardLayout>
  )
}
