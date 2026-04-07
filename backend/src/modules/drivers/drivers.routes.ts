import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../../config/database'
import { authenticate } from '../../shared/middleware/authenticate'
import { authorize } from '../../shared/middleware/rbac'
import { parsePagination, buildPaginatedResponse } from '../../shared/utils/pagination'

const driverSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().optional(),
  phone: z.string().max(20).optional(),
  cpf: z.string().max(14).optional(),
  cnhNumber: z.string().max(20),
  cnhCategory: z.string().max(5).optional(),
  cnhExpiry: z.string().datetime(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
  notes: z.string().optional(),
})

export async function driversRoutes(app: FastifyInstance): Promise<void> {
  const auth = { preHandler: [authenticate] }
  const adminOrManager = { preHandler: [authenticate, authorize('ADMIN', 'MANAGER')] }

  // GET /api/drivers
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
              { name: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
              { cnhNumber: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    }

    const [data, total] = await Promise.all([
      prisma.driver.findMany({ where, skip, take: limit, orderBy: { name: 'asc' } }),
      prisma.driver.count({ where }),
    ])

    return reply.send(buildPaginatedResponse(data, total, page, limit))
  })

  // POST /api/drivers
  app.post('/', adminOrManager, async (request, reply) => {
    const body = driverSchema.parse(request.body)
    const driver = await prisma.driver.create({
      data: { ...body, cnhExpiry: new Date(body.cnhExpiry) },
    })
    return reply.code(201).send(driver)
  })

  // GET /api/drivers/:id
  app.get('/:id', auth, async (request, reply) => {
    const { id } = request.params as { id: string }
    const driver = await prisma.driver.findUnique({
      where: { id },
      include: {
        vehicles: {
          include: { vehicle: { select: { id: true, plate: true, brand: true, model: true } } },
          where: { isActive: true },
        },
        documents: { orderBy: { expiryDate: 'asc' } },
      },
    })
    if (!driver) return reply.code(404).send({ message: 'Motorista não encontrado' })
    return reply.send(driver)
  })

  // PUT /api/drivers/:id
  app.put('/:id', adminOrManager, async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = driverSchema.partial().parse(request.body)
    const data: any = { ...body }
    if (body.cnhExpiry) data.cnhExpiry = new Date(body.cnhExpiry)
    const driver = await prisma.driver.update({ where: { id }, data })
    return reply.send(driver)
  })

  // DELETE /api/drivers/:id
  app.delete('/:id', { preHandler: [authenticate, authorize('ADMIN')] }, async (request, reply) => {
    const { id } = request.params as { id: string }
    await prisma.driver.update({ where: { id }, data: { status: 'INACTIVE' } })
    return reply.code(204).send()
  })
}
