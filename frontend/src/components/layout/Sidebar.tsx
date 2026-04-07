import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Car,
  Users,
  DollarSign,
  Wrench,
  FileText,
  Bell,
  Shield,
  Truck,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { type UserRole } from '@/stores/auth.store'
import { cn } from '@/lib/utils'
import { Separator } from '@/components/ui/separator'

interface NavItem {
  path: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  roles: UserRole[]
}

const navItems: NavItem[] = [
  {
    path: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    path: '/vehicles',
    label: 'Veículos',
    icon: Car,
    roles: ['ADMIN', 'MANAGER', 'OPERATOR'],
  },
  {
    path: '/drivers',
    label: 'Motoristas',
    icon: Users,
    roles: ['ADMIN', 'MANAGER', 'OPERATOR'],
  },
  {
    path: '/expenses',
    label: 'Despesas',
    icon: DollarSign,
    roles: ['ADMIN', 'MANAGER', 'OPERATOR'],
  },
  {
    path: '/maintenances',
    label: 'Manutenções',
    icon: Wrench,
    roles: ['ADMIN', 'MANAGER', 'OPERATOR'],
  },
  {
    path: '/documents',
    label: 'Documentos',
    icon: FileText,
    roles: ['ADMIN', 'MANAGER', 'OPERATOR'],
  },
  {
    path: '/alerts',
    label: 'Alertas',
    icon: Bell,
    roles: ['ADMIN', 'MANAGER', 'OPERATOR'],
  },
  {
    path: '/users',
    label: 'Usuários',
    icon: Shield,
    roles: ['ADMIN'],
  },
]

export function Sidebar() {
  const { user } = useAuth()

  const visibleItems = navItems.filter(item =>
    item.roles.includes(user?.role as UserRole)
  )

  return (
    <aside className="w-64 min-h-screen bg-slate-900 flex flex-col">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary flex-shrink-0">
          <Truck className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <p className="text-white font-semibold text-sm leading-tight">Fleet Manager</p>
          <p className="text-slate-400 text-xs">Gestão de Frotas</p>
        </div>
      </div>

      <Separator className="bg-slate-800" />

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {visibleItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              )
            }
          >
            <item.icon className="w-4 h-4 flex-shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* User info */}
      <Separator className="bg-slate-800" />
      <div className="px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
            <span className="text-primary text-sm font-semibold">
              {user?.name?.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="overflow-hidden">
            <p className="text-white text-sm font-medium truncate">{user?.name}</p>
            <p className="text-slate-400 text-xs truncate">{user?.role}</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
