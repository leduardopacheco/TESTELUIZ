import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../../config/database'
import { authenticate } from '../../shared/middleware/authenticate'
import { authorize } from '../../shared/middleware/rbac'
import { parsePagination, buildPaginatedResponse } from '../../shared/utils/pagination'

const maintenanceSchema = z.object({
  vehicleId: z.string().uuid(),
  type: z.enum(['PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'RECALL']),
  description: z.string().min(1),
  scheduledDate: z.string().datetime(),
  completedDate: z.string().datetime().optional().nullable(),
  status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE', 'CANCELLED']).optional(),
  cost: z.number().nonnegative().optional().nullable(),
  provider: z.string().max(100).optional(),
  notes: z.string().optional(),
  mileageAtService: z.number().int().nonnegative().optional().nullable(),
})

export async function maintenancesRoutes(app: FastifyInstance): Promise<void> {
  const auth = { preHandler: [authenticate] }
  const adminOrManager = { preHandler: [authenticate, authorize('ADMIN', 'MANAGER')] }

  // GET /api/maintenances
  app.get('/', auth, async (request, reply) => {
    const query = request.query as Record<string, string>
    const { page, limit, skip } = parsePagination(query)
    const status = query.status as string | undefined
    const type = query.type as string | undefined
    const vehicleId = query.vehicleId as string | undefined

    const where = {
      ...(status ? { status: status as any } : {}),
      ...(type ? { type: type as any } : {}),
      ...(vehicleId ? { vehicleId } : {}),
    }

    const [data, total] = await Promise.all([
      prisma.maintenance.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scheduledDate: 'desc' },
        include: { vehicle: { select: { plate: true, brand: true, model: true } } },
      }),
      prisma.maintenance.count({ where }),
    ])

    return reply.send(buildPaginatedResponse(data, total, page, limit))
  })

  // POST /api/maintenances
  app.post('/', adminOrManager, async (request, reply) => {
    const body = maintenanceSchema.parse(request.body)
    const maintenance = await prisma.maintenance.create({
      data: {
        vehicleId: body.vehicleId,
        type: body.type,
        description: body.description,
        status: body.status ?? 'SCHEDULED',
        scheduledDate: new Date(body.scheduledDate),
        completedDate: body.completedDate ? new Date(body.completedDate) : null,
        cost: body.cost ?? null,
        provider: body.provider,
        notes: body.notes,
        mileageAtService: body.mileageAtService ?? null,
      },
      include: { vehicle: { select: { plate: true, brand: true, model: true } } },
    })
    return reply.code(201).send(maintenance)
  })

  // GET /api/maintenances/:id
  app.get('/:id', auth, async (request, reply) => {
    const { id } = request.params as { id: string }
    const maintenance = await prisma.maintenance.findUnique({
      where: { id },
      include: { vehicle: { select: { plate: true, brand: true, model: true } } },
    })
    if (!maintenance) return reply.code(404).send({ message: 'Manutenção não encontrada' })
    return reply.send(maintenance)
  })

  // PUT /api/maintenances/:id
  app.put('/:id', adminOrManager, async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = maintenanceSchema.partial().parse(request.body)
    const data: any = { ...body }
    if (body.scheduledDate) data.scheduledDate = new Date(body.scheduledDate)
    if (body.completedDate) data.completedDate = new Date(body.completedDate)
    const maintenance = await prisma.maintenance.update({
      where: { id },
      data,
      include: { vehicle: { select: { plate: true, brand: true, model: true } } },
    })
    return reply.send(maintenance)
  })

  // DELETE /api/maintenances/:id
  app.delete('/:id', adminOrManager, async (request, reply) => {
    const { id } = request.params as { id: string }
    await prisma.maintenance.update({ where: { id }, data: { status: 'CANCELLED' } })
    return reply.code(204).send()
  })
}
