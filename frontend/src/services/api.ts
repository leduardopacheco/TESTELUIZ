import { api } from '@/lib/axios'
import { type AuthUser } from '@/stores/auth.store'

// ── Shared types ──────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
}

export interface ListParams {
  page?: number
  limit?: number
  search?: string
  [key: string]: unknown
}

// ── Domain types ──────────────────────────────────────────────────────────────

export type UserRole = 'ADMIN' | 'MANAGER' | 'OPERATOR'
export type VehicleStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'
export type DriverStatus = 'ACTIVE' | 'INACTIVE'
export type ExpenseType = 'FUEL' | 'PARTS' | 'SERVICES' | 'FINES' | 'IPVA' | 'INSURANCE' | 'OTHER'
export type MaintenanceType = 'PREVENTIVE' | 'CORRECTIVE'
export type MaintenanceStatus = 'SCHEDULED' | 'COMPLETED' | 'OVERDUE'
export type DocumentOwnerType = 'VEHICLE' | 'DRIVER'
export type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO'

export interface Vehicle {
  id: string
  plate: string
  brand: string
  model: string
  year: number
  color?: string
  renavam?: string
  chassis?: string
  fuelType?: string
  mileage?: number
  status: VehicleStatus
  notes?: string
  createdAt: string
  updatedAt?: string
}

export interface Driver {
  id: string
  name: string
  cnhNumber: string
  cnhCategory?: string
  cnhExpiry: string
  cpf?: string
  phone?: string
  email?: string
  status: DriverStatus
  notes?: string
  createdAt: string
  updatedAt?: string
}

export interface Expense {
  id: string
  vehicleId: string
  vehicle?: Pick<Vehicle, 'id' | 'plate' | 'brand' | 'model'>
  type: ExpenseType
  amount: string
  description?: string
  date: string
  createdById: string
  createdAt: string
}

export interface Maintenance {
  id: string
  vehicleId: string
  vehicle?: Pick<Vehicle, 'id' | 'plate' | 'brand' | 'model'>
  type: MaintenanceType
  description: string
  status: MaintenanceStatus
  scheduledDate: string
  completedDate?: string
  cost?: string
  createdAt: string
}

export interface Document {
  id: string
  ownerType: DocumentOwnerType
  vehicleId?: string
  vehicle?: Pick<Vehicle, 'id' | 'plate' | 'brand' | 'model'>
  driverId?: string
  driver?: Pick<Driver, 'id' | 'name'>
  type: string
  number?: string
  issueDate?: string
  expiryDate: string
  createdAt: string
}

export interface Alert {
  id: string
  type: 'DOCUMENT' | 'CNH' | 'MAINTENANCE'
  severity: AlertSeverity
  title: string
  description: string
  daysUntilExpiry: number
  entityId: string
  entityName: string
  expiryDate: string
}

export interface DashboardSummary {
  vehicles: { total: number; active: number }
  drivers: { total: number; active: number }
  expenses: { last30Days: number }
  maintenances: { pending: number }
  alerts: { total: number; critical: number }
}

export interface ExpenseByMonth {
  month: string
  total: number
}

export interface ExpenseByVehicle {
  vehicleId: string
  plate: string
  model: string
  total: number
}

export interface ExpenseByType {
  type: ExpenseType
  total: number
}

export interface MaintenanceStatusCount {
  status: MaintenanceStatus
  count: number
}

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  createdAt: string
}

// ── Auth API ──────────────────────────────────────────────────────────────────

export const authApi = {
  async login(email: string, password: string): Promise<{ user: AuthUser; token: string }> {
    const res = await api.post('/auth/login', { email, password })
    return res.data
  },

  async register(
    name: string,
    email: string,
    password: string
  ): Promise<{ user: AuthUser; token: string }> {
    const res = await api.post('/auth/register', { name, email, password })
    return res.data
  },

  async me(): Promise<AuthUser> {
    const res = await api.get('/auth/me')
    return res.data
  },
}

// ── Vehicles API ──────────────────────────────────────────────────────────────

export const vehiclesApi = {
  async list(params?: ListParams): Promise<PaginatedResponse<Vehicle>> {
    const res = await api.get('/vehicles', { params })
    return res.data
  },

  async get(id: string): Promise<Vehicle> {
    const res = await api.get(`/vehicles/${id}`)
    return res.data
  },

  async create(data: Omit<Vehicle, 'id' | 'createdAt'>): Promise<Vehicle> {
    const res = await api.post('/vehicles', data)
    return res.data
  },

  async update(id: string, data: Partial<Vehicle>): Promise<Vehicle> {
    const res = await api.put(`/vehicles/${id}`, data)
    return res.data
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/vehicles/${id}`)
  },

  async assignDriver(vehicleId: string, data: { driverId: string; startDate: string }): Promise<void> {
    await api.post(`/vehicles/${vehicleId}/drivers`, data)
  },

  async getExpenses(vehicleId: string, params?: ListParams): Promise<PaginatedResponse<Expense>> {
    const res = await api.get(`/vehicles/${vehicleId}/expenses`, { params })
    return res.data
  },

  async getMaintenances(vehicleId: string, params?: ListParams): Promise<PaginatedResponse<Maintenance>> {
    const res = await api.get(`/vehicles/${vehicleId}/maintenances`, { params })
    return res.data
  },

  async getDocuments(vehicleId: string, params?: ListParams): Promise<PaginatedResponse<Document>> {
    const res = await api.get(`/vehicles/${vehicleId}/documents`, { params })
    return res.data
  },
}

// ── Drivers API ───────────────────────────────────────────────────────────────

export const driversApi = {
  async list(params?: ListParams): Promise<PaginatedResponse<Driver>> {
    const res = await api.get('/drivers', { params })
    return res.data
  },

  async get(id: string): Promise<Driver> {
    const res = await api.get(`/drivers/${id}`)
    return res.data
  },

  async create(data: Omit<Driver, 'id' | 'createdAt'>): Promise<Driver> {
    const res = await api.post('/drivers', data)
    return res.data
  },

  async update(id: string, data: Partial<Driver>): Promise<Driver> {
    const res = await api.put(`/drivers/${id}`, data)
    return res.data
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/drivers/${id}`)
  },
}

// ── Expenses API ──────────────────────────────────────────────────────────────

export const expensesApi = {
  async list(params?: ListParams): Promise<PaginatedResponse<Expense>> {
    const res = await api.get('/expenses', { params })
    return res.data
  },

  async get(id: string): Promise<Expense> {
    const res = await api.get(`/expenses/${id}`)
    return res.data
  },

  async create(data: Omit<Expense, 'id' | 'createdAt'>): Promise<Expense> {
    const res = await api.post('/expenses', data)
    return res.data
  },

  async update(id: string, data: Partial<Expense>): Promise<Expense> {
    const res = await api.put(`/expenses/${id}`, data)
    return res.data
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/expenses/${id}`)
  },
}

// ── Maintenances API ──────────────────────────────────────────────────────────

export const maintenancesApi = {
  async list(params?: ListParams): Promise<PaginatedResponse<Maintenance>> {
    const res = await api.get('/maintenances', { params })
    return res.data
  },

  async get(id: string): Promise<Maintenance> {
    const res = await api.get(`/maintenances/${id}`)
    return res.data
  },

  async create(data: Omit<Maintenance, 'id' | 'createdAt'>): Promise<Maintenance> {
    const res = await api.post('/maintenances', data)
    return res.data
  },

  async update(id: string, data: Partial<Maintenance>): Promise<Maintenance> {
    const res = await api.put(`/maintenances/${id}`, data)
    return res.data
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/maintenances/${id}`)
  },
}

// ── Documents API ─────────────────────────────────────────────────────────────

export const documentsApi = {
  async list(params?: ListParams): Promise<PaginatedResponse<Document>> {
    const res = await api.get('/documents', { params })
    return res.data
  },

  async get(id: string): Promise<Document> {
    const res = await api.get(`/documents/${id}`)
    return res.data
  },

  async create(data: Omit<Document, 'id' | 'createdAt'>): Promise<Document> {
    const res = await api.post('/documents', data)
    return res.data
  },

  async update(id: string, data: Partial<Document>): Promise<Document> {
    const res = await api.put(`/documents/${id}`, data)
    return res.data
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/documents/${id}`)
  },
}

// ── Alerts API ────────────────────────────────────────────────────────────────

export const alertsApi = {
  async list(days = 30): Promise<Alert[]> {
    const res = await api.get('/alerts', { params: { days } })
    return res.data
  },

  async count(): Promise<{ count: number }> {
    const res = await api.get('/alerts/count')
    return res.data
  },
}

// ── Dashboard API ─────────────────────────────────────────────────────────────

export const dashboardApi = {
  async summary(): Promise<DashboardSummary> {
    const res = await api.get('/dashboard/summary')
    return res.data
  },

  async expensesByMonth(): Promise<ExpenseByMonth[]> {
    const res = await api.get('/dashboard/expenses-by-month')
    return res.data
  },

  async expensesByVehicle(): Promise<ExpenseByVehicle[]> {
    const res = await api.get('/dashboard/expenses-by-vehicle')
    return res.data
  },

  async expensesByType(): Promise<ExpenseByType[]> {
    const res = await api.get('/dashboard/expenses-by-type')
    return res.data
  },

  async maintenanceStatus(): Promise<MaintenanceStatusCount[]> {
    const res = await api.get('/dashboard/maintenance-status')
    return res.data
  },
}

// ── Users API ─────────────────────────────────────────────────────────────────

export const usersApi = {
  async list(params?: ListParams): Promise<PaginatedResponse<User>> {
    const res = await api.get('/users', { params })
    return res.data
  },

  async get(id: string): Promise<User> {
    const res = await api.get(`/users/${id}`)
    return res.data
  },

  async create(data: Omit<User, 'id' | 'createdAt'> & { password: string }): Promise<User> {
    const res = await api.post('/users', data)
    return res.data
  },

  async update(id: string, data: Partial<User>): Promise<User> {
    const res = await api.put(`/users/${id}`, data)
    return res.data
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/users/${id}`)
  },
}
