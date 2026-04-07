import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../../config/database'
import { authenticate } from '../../shared/middleware/authenticate'
import { authorize } from '../../shared/middleware/rbac'
import { parsePagination, buildPaginatedResponse } from '../../shared/utils/pagination'

const vehicleSchema = z.object({
  plate: z.string().min(7).max(8).toUpperCase(),
  brand: z.string().min(1).max(50),
  model: z.string().min(1).max(50),
  year: z.number().int().min(1990).max(new Date().getFullYear() + 1),
  color: z.string().max(30).optional(),
  renavam: z.string().max(20).optional(),
  chassis: z.string().max(30).optional(),
  fuelType: z.string().max(20).optional(),
  status: z.enum(['ACTIVE', 'MAINTENANCE', 'INACTIVE']).optional(),
  mileage: z.number().int().min(0).optional(),
  notes: z.string().optional(),
})

const assignDriverSchema = z.object({
  driverId: z.string().uuid(),
  startDate: z.string().datetime().optional(),
})

export async function vehiclesRoutes(app: FastifyInstance): Promise<void> {
  const auth = { preHandler: [authenticate] }
  const adminOrManager = { preHandler: [authenticate, authorize('ADMIN', 'MANAGER')] }

  // GET /api/vehicles
  app.get('/', auth, async (request, reply) => {
    const query = request.query as Record<string, string>
    const { page, limit, skip } = parsePagination(query)
    const status = query.status as string | undefined
    const search = query.search as string | undefined

    const where = {
      ...(status ? { status: status as any } : {}),
      ...(search
        ? {
            OR: [
              { plate: { contains: search, mode: 'insensitive' as const } },
              { brand: { contains: search, mode: 'insensitive' as const } },
              { model: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    }

    const [data, total] = await Promise.all([
      prisma.vehicle.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      prisma.vehicle.count({ where }),
    ])

    return reply.send(buildPaginatedResponse(data, total, page, limit))
  })

  // POST /api/vehicles
  app.post('/', adminOrManager, async (request, reply) => {
    const body = vehicleSchema.parse(request.body)
    const vehicle = await prisma.vehicle.create({ data: body })
    return reply.code(201).send(vehicle)
  })

  // GET /api/vehicles/:id
  app.get('/:id', auth, async (request, reply) => {
    const { id } = request.params as { id: string }
    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
      include: {
        drivers: {
          include: { driver: { select: { id: true, name: true, status: true } } },
          where: { isActive: true },
        },
      },
    })
    if (!vehicle) return reply.code(404).send({ message: 'Veículo não encontrado' })
    return reply.send(vehicle)
  })

  // PUT /api/vehicles/:id
  app.put('/:id', adminOrManager, async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = vehicleSchema.partial().parse(request.body)
    const vehicle = await prisma.vehicle.update({ where: { id }, data: body })
    return reply.send(vehicle)
  })

  // DELETE /api/vehicles/:id
  app.delete('/:id', { preHandler: [authenticate, authorize('ADMIN')] }, async (request, reply) => {
    const { id } = request.params as { id: string }
    await prisma.vehicle.update({ where: { id }, data: { status: 'INACTIVE' } })
    return reply.code(204).send()
  })

  // GET /api/vehicles/:id/expenses
  app.get('/:id/expenses', auth, async (request, reply) => {
    const { id } = request.params as { id: string }
    const query = request.query as Record<string, string>
    const { page, limit, skip } = parsePagination(query)
    const [data, total] = await Promise.all([
      prisma.expense.findMany({ where: { vehicleId: id }, skip, take: limit, orderBy: { date: 'desc' } }),
      prisma.expense.count({ where: { vehicleId: id } }),
    ])
    return reply.send(buildPaginatedResponse(data, total, page, limit))
  })

  // GET /api/vehicles/:id/maintenances
  app.get('/:id/maintenances', auth, async (request, reply) => {
    const { id } = request.params as { id: string }
    const query = request.query as Record<string, string>
    const { page, limit, skip } = parsePagination(query)
    const [data, total] = await Promise.all([
      prisma.maintenance.findMany({ where: { vehicleId: id }, skip, take: limit, orderBy: { scheduledDate: 'desc' } }),
      prisma.maintenance.count({ where: { vehicleId: id } }),
    ])
    return reply.send(buildPaginatedResponse(data, total, page, limit))
  })

  // GET /api/vehicles/:id/documents
  app.get('/:id/documents', auth, async (request, reply) => {
    const { id } = request.params as { id: string }
    const documents = await prisma.document.findMany({
      where: { vehicleId: id },
      orderBy: { expiryDate: 'asc' },
    })
    return reply.send(documents)
  })

  // POST /api/vehicles/:id/drivers
  app.post('/:id/drivers', adminOrManager, async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = assignDriverSchema.parse(request.body)

    // Deactivate current assignment
    await prisma.vehicleDriver.updateMany({
      where: { vehicleId: id, isActive: true },
      data: { isActive: false, endDate: new Date() },
    })

    const assignment = await prisma.vehicleDriver.create({
      data: {
        vehicleId: id,
        driverId: body.driverId,
        startDate: body.startDate ? new Date(body.startDate) : new Date(),
        isActive: true,
      },
      include: { driver: true, vehicle: true },
    })
    return reply.code(201).send(assignment)
  })
}
