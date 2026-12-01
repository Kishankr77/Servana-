import { NavLink } from 'react-router-dom'
import {
  Bell,
  Bookmark,
  BriefcaseBusiness,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MessageSquare,
  PlusCircle,
  Settings,
  Star,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import Logo from './Logo'

const roleConfig = {
  employer: {
    label: 'Employer workspace',
    groups: [
      {
        label: 'Workspace',
        links: [
          { label: 'Dashboard', to: '/employer/dashboard', icon: LayoutDashboard, end: true },
          { label: 'Post a Job', to: '/employer/post-job', icon: PlusCircle },
          { label: 'Find Workers', to: '/employer/find-workers', icon: Users },
          { label: 'Direct Hiring', to: '/employer/direct-hiring', icon: BriefcaseBusiness },
          { label: 'My Job Posts', to: '/employer/jobs', icon: ClipboardList },
          { label: 'Applications', to: '/employer/applications', icon: CheckCircle2 },
          { label: 'Hired Workers', to: '/employer/hired-workers', icon: UserRound },
          { label: 'Service Bookings', to: '/employer/service-bookings', icon: CalendarCheck },
        ],
      },
      {
        label: 'Account',
        links: [
          { label: 'Messages', to: '/employer/messages', icon: MessageSquare },
          { label: 'Notifications', to: '/employer/notifications', icon: Bell },
          { label: 'Profile Settings', to: '/employer/profile', icon: Settings },
        ],
      },
    ],
  },
  worker: {
    label: 'Employee workspace',
    groups: [
      {
        label: 'Workspace',
        links: [
          { label: 'Dashboard', to: '/worker/dashboard', icon: LayoutDashboard, end: true },
          { label: 'Find Work', to: '/worker/find-work', icon: BriefcaseBusiness },
          { label: 'My Applications', to: '/worker/applications', icon: ClipboardList },
          { label: 'Hiring Requests', to: '/worker/hiring-requests', icon: CalendarCheck },
          { label: 'My Work', to: '/worker/my-work', icon: CheckCircle2 },
          { label: 'Saved Jobs', to: '/worker/saved-jobs', icon: Bookmark },
          { label: 'Reviews & Ratings', to: '/worker/reviews', icon: Star },
        ],
      },
      {
        label: 'Account',
        links: [
          { label: 'Messages', to: '/worker/messages', icon: MessageSquare },
          { label: 'My Profile', to: '/worker/profile', icon: UserRound },
          { label: 'Availability Settings', to: '/worker/availability', icon: CalendarDays },
          { label: 'Notifications', to: '/worker/notifications', icon: Bell },
        ],
      },
    ],
  },
}

export default function Sidebar({ role = 'employer', open = false, onClose, onLogout }) {
  const config = roleConfig[role] || roleConfig.employer

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-navy-950 text-white transition-transform duration-300 lg:translate-x-0 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/10 px-6">
        <Logo light compact />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-6 pt-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-400">
          {config.label}
        </p>
      </div>

      <nav className="mt-3 flex-1 overflow-y-auto px-3 pb-6" aria-label="Dashboard navigation">
        {config.groups.map((group) => (
          <div key={group.label} className="mb-7">
            <p className="mb-2 px-3.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.links.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition ${
                        isActive
                          ? 'bg-teal-500/15 text-teal-300 ring-1 ring-inset ring-teal-400/20'
                          : 'text-white/60 hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-[17px] w-[17px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}

        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <LifeBuoy className="h-5 w-5 text-teal-300" />
          <p className="mt-3 text-sm font-semibold">Need a hand?</p>
          <p className="mt-1 text-xs leading-5 text-white/50">
            See how hiring and applications work on Servana.
          </p>
          <NavLink
            to="/#how-it-works"
            onClick={onClose}
            className="mt-3 inline-flex text-xs font-bold text-teal-300 hover:text-teal-200"
          >
            View the guide →
          </NavLink>
        </div>
      </nav>

      <div className="border-t border-white/10 p-4">
        <button
          type="button"
          onClick={() => {
            onClose?.()
            onLogout?.()
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/65 transition hover:bg-rose-500/10 hover:text-rose-200"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Logout
        </button>
      </div>
    </aside>
  )
}
