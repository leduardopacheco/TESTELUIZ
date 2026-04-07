import { Badge } from '@/components/ui/badge'

type VehicleStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'
type DriverStatus = 'ACTIVE' | 'INACTIVE'
type MaintenanceStatus = 'SCHEDULED' | 'COMPLETED' | 'OVERDUE'
type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO'

const vehicleStatusMap: Record<VehicleStatus, { label: string; variant: 'success' | 'outline' | 'warning' }> = {
  ACTIVE: { label: 'Ativo', variant: 'success' },
  INACTIVE: { label: 'Inativo', variant: 'outline' },
  MAINTENANCE: { label: 'Manutenção', variant: 'warning' },
}

const driverStatusMap: Record<DriverStatus, { label: string; variant: 'success' | 'outline' }> = {
  ACTIVE: { label: 'Ativo', variant: 'success' },
  INACTIVE: { label: 'Inativo', variant: 'outline' },
}

const maintenanceStatusMap: Record<MaintenanceStatus, { label: string; variant: 'info' | 'success' | 'critical' }> = {
  SCHEDULED: { label: 'Agendado', variant: 'info' },
  COMPLETED: { label: 'Concluído', variant: 'success' },
  OVERDUE: { label: 'Atrasado', variant: 'critical' },
}

const alertSeverityMap: Record<AlertSeverity, { label: string; variant: 'critical' | 'warning' | 'info' }> = {
  CRITICAL: { label: 'Crítico', variant: 'critical' },
  WARNING: { label: 'Atenção', variant: 'warning' },
  INFO: { label: 'Info', variant: 'info' },
}

export function VehicleStatusBadge({ status }: { status: VehicleStatus }) {
  const { label, variant } = vehicleStatusMap[status]
  return <Badge variant={variant}>{label}</Badge>
}

export function DriverStatusBadge({ status }: { status: DriverStatus }) {
  const { label, variant } = driverStatusMap[status]
  return <Badge variant={variant}>{label}</Badge>
}

export function MaintenanceStatusBadge({ status }: { status: MaintenanceStatus }) {
  const { label, variant } = maintenanceStatusMap[status]
  return <Badge variant={variant}>{label}</Badge>
}

export function AlertSeverityBadge({ severity }: { severity: AlertSeverity }) {
  const { label, variant } = alertSeverityMap[severity]
  return <Badge variant={variant}>{label}</Badge>
}
