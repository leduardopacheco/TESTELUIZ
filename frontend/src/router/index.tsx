import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { type UserRole } from '@/stores/auth.store'

// Layouts
import { AppLayout } from '@/components/layout/AppLayout'
import { AuthLayout } from '@/components/layout/AuthLayout'

// Auth pages
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'

// Pages
import { DashboardPage } from '@/pages/DashboardPage'
import { VehiclesPage } from '@/pages/VehiclesPage'
import { VehicleDetailPage } from '@/pages/VehicleDetailPage'
import { DriversPage } from '@/pages/DriversPage'

// Placeholder page for routes not yet implemented
import { NotFoundPage } from '@/pages/NotFoundPage'

// ── Route guards ──────────────────────────────────────────────────────────────

function ProtectedRoute() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />
}

function PublicRoute() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />
}

function RoleGuard({ roles }: { roles: UserRole[] }) {
  const { hasRole } = useAuth()
  return hasRole(...roles) ? <Outlet /> : <Navigate to="/dashboard" replace />
}

// ── Placeholder for unimplemented pages (Phase 2+) ───────────────────────────
function ComingSoon({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <h2 className="text-2xl font-semibold text-foreground">{title}</h2>
      <p className="text-muted-foreground">Implementação prevista na Fase 2</p>
    </div>
  )
}

// ── Router ────────────────────────────────────────────────────────────────────
export function AppRouter() {
  return (
    <Routes>
      {/* Public routes */}
      <Route element={<PublicRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
      </Route>

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />

          {/* Dashboard – ADMIN e MANAGER */}
          <Route element={<RoleGuard roles={['ADMIN', 'MANAGER']} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>

          {/* Vehicles */}
          <Route path="/vehicles" element={<VehiclesPage />} />
          <Route path="/vehicles/:id" element={<VehicleDetailPage />} />

          {/* Drivers */}
          <Route path="/drivers" element={<DriversPage />} />

          {/* Expenses */}
          <Route path="/expenses" element={<ComingSoon title="Despesas" />} />

          {/* Maintenances */}
          <Route path="/maintenances" element={<ComingSoon title="Manutenções" />} />

          {/* Documents */}
          <Route path="/documents" element={<ComingSoon title="Documentos" />} />

          {/* Alerts */}
          <Route path="/alerts" element={<ComingSoon title="Central de Alertas" />} />

          {/* Users – ADMIN only */}
          <Route element={<RoleGuard roles={['ADMIN']} />}>
            <Route path="/users" element={<ComingSoon title="Usuários" />} />
          </Route>
        </Route>
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
