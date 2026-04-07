import cron from 'node-cron'
import { prisma } from '../config/database'

export type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO'

export interface Alert {
  id: string
  type: 'DOCUMENT' | 'CNH' | 'MAINTENANCE'
  severity: AlertSeverity
  title: string
  description: string
  daysUntilExpiry: number
  entityId: string
  entityName: string
  expiryDate: Date
}

function getSeverity(daysUntilExpiry: number): AlertSeverity {
  if (daysUntilExpiry <= 7) return 'CRITICAL'
  if (daysUntilExpiry <= 15) return 'WARNING'
  return 'INFO'
}

/**
 * Retrieves active alerts for documents, CNHs, and maintenances
 * within the specified number of days.
 */
export async function getAlerts(days = 30): Promise<Alert[]> {
  const horizon = new Date()
  horizon.setDate(horizon.getDate() + days)

  const now = new Date()
  const alerts: Alert[] = []

  // Vehicle and driver documents expiring within horizon
  const documents = await prisma.document.findMany({
    where: { expiryDate: { lte: horizon } },
    include: {
      vehicle: { select: { plate: true, brand: true, model: true } },
      driver: { select: { name: true } },
    },
  })

  for (const doc of documents) {
    const daysUntilExpiry = Math.ceil(
      (doc.expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    )
    const entityName = doc.vehicle
      ? `${doc.vehicle.brand} ${doc.vehicle.model} (${doc.vehicle.plate})`
      : doc.driver?.name ?? 'Unknown'

    alerts.push({
      id: `doc-${doc.id}`,
      type: 'DOCUMENT',
      severity: getSeverity(daysUntilExpiry),
      title: `Documento vencendo: ${doc.type}`,
      description: `${entityName} – vence em ${daysUntilExpiry} dia(s)`,
      daysUntilExpiry,
      entityId: doc.id,
      entityName,
      expiryDate: doc.expiryDate,
    })
  }

  // Driver CNH expiring within horizon
  const drivers = await prisma.driver.findMany({
    where: { cnhExpiry: { lte: horizon } },
  })

  for (const driver of drivers) {
    const daysUntilExpiry = Math.ceil(
      (driver.cnhExpiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    )
    alerts.push({
      id: `cnh-${driver.id}`,
      type: 'CNH',
      severity: getSeverity(daysUntilExpiry),
      title: `CNH vencendo: ${driver.name}`,
      description: `CNH nº ${driver.cnhNumber} – vence em ${daysUntilExpiry} dia(s)`,
      daysUntilExpiry,
      entityId: driver.id,
      entityName: driver.name,
      expiryDate: driver.cnhExpiry,
    })
  }

  // Scheduled maintenances due within horizon
  const maintenances = await prisma.maintenance.findMany({
    where: {
      status: 'SCHEDULED',
      scheduledDate: { lte: horizon },
    },
    include: {
      vehicle: { select: { plate: true, brand: true, model: true } },
    },
  })

  for (const maint of maintenances) {
    const daysUntilExpiry = Math.ceil(
      (maint.scheduledDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    )
    const vehicleName = `${maint.vehicle.brand} ${maint.vehicle.model} (${maint.vehicle.plate})`

    alerts.push({
      id: `maint-${maint.id}`,
      type: 'MAINTENANCE',
      severity: getSeverity(daysUntilExpiry),
      title: `Manutenção agendada: ${maint.type}`,
      description: `${vehicleName} – ${maint.description} em ${daysUntilExpiry} dia(s)`,
      daysUntilExpiry,
      entityId: maint.id,
      entityName: vehicleName,
      expiryDate: maint.scheduledDate,
    })
  }

  // Sort by most critical first
  return alerts.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry)
}

/**
 * Cron job that runs daily at midnight to mark overdue maintenances.
 */
export function startAlertCron(): void {
  cron.schedule('0 0 * * *', async () => {
    console.info('[AlertCron] Running daily alert check...')
    try {
      await prisma.maintenance.updateMany({
        where: {
          status: 'SCHEDULED',
          scheduledDate: { lt: new Date() },
        },
        data: { status: 'OVERDUE' },
      })
      console.info('[AlertCron] Overdue maintenances updated.')
    } catch (err) {
      console.error('[AlertCron] Error updating overdue maintenances:', err)
    }
  })

  console.info('✓ Alert cron job scheduled (daily at midnight)')
}
