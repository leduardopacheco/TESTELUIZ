import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import {
  Car,
  Users,
  DollarSign,
  Wrench,
  FileWarning,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/shared/PageHeader'
import { dashboardApi, type ExpenseType, type MaintenanceStatus } from '@/services/api'
import { formatCurrency } from '@/lib/utils'

// ── Label maps ────────────────────────────────────────────────────────────────

const EXPENSE_TYPE_LABELS: Record<ExpenseType, string> = {
  FUEL: 'Combustível',
  PARTS: 'Peças',
  SERVICES: 'Serviços',
  FINES: 'Multas',
  IPVA: 'IPVA',
  INSURANCE: 'Seguro',
  OTHER: 'Outros',
}

const MAINTENANCE_STATUS_LABELS: Record<MaintenanceStatus, string> = {
  SCHEDULED: 'Agendada',
  COMPLETED: 'Concluída',
  OVERDUE: 'Atrasada',
}

const CHART_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899']

const MAINTENANCE_COLORS: Record<string, string> = {
  SCHEDULED: '#3b82f6',
  COMPLETED: '#22c55e',
  OVERDUE: '#ef4444',
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SummaryCardSkeleton() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-8 rounded-md" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-8 w-24 mb-1" />
        <Skeleton className="h-3 w-40" />
      </CardContent>
    </Card>
  )
}

function ChartSkeleton({ height = 300 }: { height?: number }) {
  return <Skeleton className="w-full rounded-md" style={{ height }} />
}

// ── Custom tooltip for recharts ───────────────────────────────────────────────

function CurrencyTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-background border border-border rounded-md px-3 py-2 shadow text-sm">
      <p className="font-medium mb-1">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.name} style={{ color: entry.color }}>
          {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export function DashboardPage() {
  const { t } = useTranslation()
  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => dashboardApi.summary(),
  })

  const { data: expensesByMonth, isLoading: loadingByMonth } = useQuery({
    queryKey: ['dashboard-expenses-by-month'],
    queryFn: () => dashboardApi.expensesByMonth(),
  })

  const { data: expensesByType, isLoading: loadingByType } = useQuery({
    queryKey: ['dashboard-expenses-by-type'],
    queryFn: () => dashboardApi.expensesByType(),
  })

  const { data: expensesByVehicle, isLoading: loadingByVehicle } = useQuery({
    queryKey: ['dashboard-expenses-by-vehicle'],
    queryFn: () => dashboardApi.expensesByVehicle(),
  })

  const { data: maintenanceStatus, isLoading: loadingMaintenance } = useQuery({
    queryKey: ['dashboard-maintenance-status'],
    queryFn: () => dashboardApi.maintenanceStatus(),
  })

  // ── Derived values ──────────────────────────────────────────────────────────

  const expensesByTypeFormatted = (expensesByType ?? []).map((item) => ({
    ...item,
    name: EXPENSE_TYPE_LABELS[item.type] ?? item.type,
  }))

  const expensesByMonthFormatted = (expensesByMonth ?? []).map((item) => ({
    ...item,
    month: item.month,
  }))

  const maintenanceStatusFormatted = (maintenanceStatus ?? []).map((item) => ({
    ...item,
    name: MAINTENANCE_STATUS_LABELS[item.status] ?? item.status,
    color: MAINTENANCE_COLORS[item.status] ?? '#94a3b8',
  }))

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('dashboard.title')}
        description={t('dashboard.description')}
      />

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {loadingSummary ? (
          Array.from({ length: 5 }).map((_, i) => <SummaryCardSkeleton key={i} />)
        ) : (
          <>
            {/* Veículos */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t('dashboard.activeVehicles')}
                </CardTitle>
                <div className="p-2 bg-blue-100 rounded-md">
                  <Car className="h-4 w-4 text-blue-600" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{summary?.vehicles.active ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t('dashboard.ofVehiclesRegistered', { total: summary?.vehicles.total ?? 0 })}
                </p>
              </CardContent>
            </Card>

            {/* Motoristas */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t('dashboard.activeDrivers')}
                </CardTitle>
                <div className="p-2 bg-green-100 rounded-md">
                  <Users className="h-4 w-4 text-green-600" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{summary?.drivers.active ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t('dashboard.ofDriversRegistered', { total: summary?.drivers.total ?? 0 })}
                </p>
              </CardContent>
            </Card>

            {/* Despesas últimos 30 dias */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t('dashboard.expenses30Days')}
                </CardTitle>
                <div className="p-2 bg-purple-100 rounded-md">
                  <DollarSign className="h-4 w-4 text-purple-600" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatCurrency(summary?.expenses.last30Days ?? 0)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard.last30Days')}</p>
              </CardContent>
            </Card>

            {/* Manutenções */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t('dashboard.pendingMaintenances')}
                </CardTitle>
                <div className="p-2 bg-amber-100 rounded-md">
                  <Wrench className="h-4 w-4 text-amber-600" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{summary?.maintenances.pending ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard.scheduledOrOverdue')}</p>
              </CardContent>
            </Card>

            {/* Alertas críticos */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t('dashboard.criticalAlerts')}
                </CardTitle>
                <div className="p-2 bg-red-100 rounded-md">
                  <FileWarning className="h-4 w-4 text-red-600" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{summary?.alerts.critical ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t('dashboard.ofActiveAlerts', { total: summary?.alerts.total ?? 0 })}
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Charts row 1: Expenses by Month + Expenses by Type */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Expenses by Month — wider */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">{t('dashboard.expensesByMonth')}</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingByMonth ? (
              <ChartSkeleton height={280} />
            ) : !expensesByMonthFormatted.length ? (
              <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">
                {t('dashboard.noData')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={expensesByMonthFormatted} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
                    width={56}
                  />
                  <Tooltip content={<CurrencyTooltip />} />
                  <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Total" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Expenses by Type — narrower */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('dashboard.expensesByType')}</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingByType ? (
              <ChartSkeleton height={280} />
            ) : !expensesByTypeFormatted.length ? (
              <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">
                {t('dashboard.noData')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={expensesByTypeFormatted}
                    dataKey="total"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    outerRadius={90}
                    innerRadius={50}
                  >
                    {expensesByTypeFormatted.map((_, index) => (
                      <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => [formatCurrency(value), 'Total']}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: '11px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts row 2: Expenses by Vehicle + Maintenance Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Expenses by Vehicle — wider */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">{t('dashboard.topVehiclesByCost')}</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingByVehicle ? (
              <ChartSkeleton height={260} />
            ) : !expensesByVehicle?.length ? (
              <div className="flex items-center justify-center h-[260px] text-muted-foreground text-sm">
                {t('dashboard.noData')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={expensesByVehicle}
                  layout="vertical"
                  margin={{ top: 4, right: 8, left: 0, bottom: 4 }}
                >
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
                  />
                  <YAxis
                    type="category"
                    dataKey="plate"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={72}
                  />
                  <Tooltip content={<CurrencyTooltip />} />
                  <Bar dataKey="total" fill="#8b5cf6" radius={[0, 4, 4, 0]} name="Total" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Maintenance Status — narrower */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('dashboard.maintenanceStatus')}</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingMaintenance ? (
              <ChartSkeleton height={260} />
            ) : !maintenanceStatusFormatted.length ? (
              <div className="flex items-center justify-center h-[260px] text-muted-foreground text-sm">
                {t('dashboard.noData')}
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={maintenanceStatusFormatted}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      innerRadius={45}
                    >
                      {maintenanceStatusFormatted.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => [value, 'Qtd.']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-2">
                  {maintenanceStatusFormatted.map((item) => (
                    <div key={item.status} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-muted-foreground">{item.name}</span>
                      </div>
                      <span className="font-medium">{item.count}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
