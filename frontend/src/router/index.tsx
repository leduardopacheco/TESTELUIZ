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
import { ExpensesPage } from '@/pages/ExpensesPage'
import { MaintenancesPage } from '@/pages/MaintenancesPage'
import { DocumentsPage } from '@/pages/DocumentsPage'
import { AlertsPage } from '@/pages/AlertsPage'
import { UsersPage } from '@/pages/UsersPage'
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
          <Route path="/expenses" element={<ExpensesPage />} />

          {/* Maintenances */}
          <Route path="/maintenances" element={<MaintenancesPage />} />

          {/* Documents */}
          <Route path="/documents" element={<DocumentsPage />} />

          {/* Alerts */}
          <Route path="/alerts" element={<AlertsPage />} />

          {/* Users – ADMIN only */}
          <Route element={<RoleGuard roles={['ADMIN']} />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
