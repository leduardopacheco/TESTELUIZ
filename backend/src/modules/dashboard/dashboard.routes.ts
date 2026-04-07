import { FastifyInstance } from 'fastify'
import { prisma } from '../../config/database'
import { authenticate } from '../../shared/middleware/authenticate'
import { getAlerts } from '../../services/alert.service'

export async function dashboardRoutes(app: FastifyInstance): Promise<void> {
  const auth = { preHandler: [authenticate] }

  // GET /api/dashboard/summary
  app.get('/summary', auth, async (_request, reply) => {
    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000)

    const [
      totalVehicles,
      activeVehicles,
      totalDrivers,
      activeDrivers,
      expenseAgg,
      pendingMaintenances,
      alerts,
    ] = await Promise.all([
      prisma.vehicle.count(),
      prisma.vehicle.count({ where: { status: 'ACTIVE' } }),
      prisma.driver.count(),
      prisma.driver.count({ where: { status: 'ACTIVE' } }),
      prisma.expense.aggregate({
        where: { date: { gte: thirtyDaysAgo } },
        _sum: { amount: true },
      }),
      prisma.maintenance.count({ where: { status: { in: ['SCHEDULED', 'OVERDUE'] } } }),
      getAlerts(30),
    ])

    return reply.send({
      vehicles: { total: totalVehicles, active: activeVehicles },
      drivers: { total: totalDrivers, active: activeDrivers },
      expenses: { last30Days: Number(expenseAgg._sum.amount ?? 0) },
      maintenances: { pending: pendingMaintenances },
      alerts: {
        total: alerts.length,
        critical: alerts.filter((a) => a.severity === 'CRITICAL').length,
      },
    })
  })

  // GET /api/dashboard/expenses-by-month
  app.get('/expenses-by-month', auth, async (request, reply) => {
    const query = request.query as Record<string, string>
    const months = query.months ? parseInt(query.months) : 6

    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - months + 1)
    startDate.setDate(1)
    startDate.setHours(0, 0, 0, 0)

    const expenses = await prisma.expense.findMany({
      where: { date: { gte: startDate } },
      select: { amount: true, date: true },
    })

    const grouped: Record<string, number> = {}
    for (const expense of expenses) {
      const key = `${expense.date.getFullYear()}-${String(expense.date.getMonth() + 1).padStart(2, '0')}`
      grouped[key] = (grouped[key] ?? 0) + Number(expense.amount)
    }

    const result = Object.entries(grouped)
      .map(([month, total]) => ({ month, total }))
      .sort((a, b) => a.month.localeCompare(b.month))

    return reply.send(result)
  })

  // GET /api/dashboard/expenses-by-vehicle
  app.get('/expenses-by-vehicle', auth, async (request, reply) => {
    const query = request.query as Record<string, string>
    const limit = query.limit ? parseInt(query.limit) : 5

    const result = await prisma.expense.groupBy({
      by: ['vehicleId'],
      _sum: { amount: true },
      orderBy: { _sum: { amount: 'desc' } },
      take: limit,
    })

    const vehicles = await prisma.vehicle.findMany({
      where: { id: { in: result.map((r) => r.vehicleId) } },
      select: { id: true, plate: true, brand: true, model: true },
    })

    const vehicleMap = Object.fromEntries(vehicles.map((v) => [v.id, v]))

    return reply.send(
      result.map((r) => ({
        vehicle: vehicleMap[r.vehicleId],
        total: Number(r._sum.amount ?? 0),
      }))
    )
  })

  // GET /api/dashboard/expenses-by-type
  app.get('/expenses-by-type', auth, async (_request, reply) => {
    const result = await prisma.expense.groupBy({
      by: ['type'],
      _sum: { amount: true },
      _count: { _all: true },
      orderBy: { _sum: { amount: 'desc' } },
    })

    return reply.send(
      result.map((r) => ({
        type: r.type,
        total: Number(r._sum.amount ?? 0),
        count: r._count._all,
      }))
    )
  })

  // GET /api/dashboard/maintenance-status
  app.get('/maintenance-status', auth, async (_request, reply) => {
    const result = await prisma.maintenance.groupBy({
      by: ['status'],
      _count: { _all: true },
    })

    return reply.send(
      result.map((r) => ({
        status: r.status,
        count: r._count._all,
      }))
    )
  })
}
