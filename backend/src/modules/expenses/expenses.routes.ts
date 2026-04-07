import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../../config/database'
import { authenticate } from '../../shared/middleware/authenticate'
import { authorize } from '../../shared/middleware/rbac'
import { parsePagination, buildPaginatedResponse } from '../../shared/utils/pagination'

const expenseSchema = z.object({
  vehicleId: z.string().uuid(),
  driverId: z.string().uuid().optional().nullable(),
  type: z.enum(['FUEL', 'PARTS', 'SERVICES', 'FINES', 'IPVA', 'INSURANCE', 'TOLL', 'OTHER']),
  amount: z.number().positive(),
  date: z.string().datetime(),
  description: z.string().optional(),
  receipt: z.string().optional(),
  notes: z.string().optional(),
})

export async function expensesRoutes(app: FastifyInstance): Promise<void> {
  const auth = { preHandler: [authenticate] }
  const adminOrManager = { preHandler: [authenticate, authorize('ADMIN', 'MANAGER')] }

  // GET /api/expenses
  app.get('/', auth, async (request, reply) => {
    const query = request.query as Record<string, string>
    const { page, limit, skip } = parsePagination(query)
    const type = query.type as string | undefined
    const vehicleId = query.vehicleId as string | undefined
    const driverId = query.driverId as string | undefined
    const from = query.from ? new Date(query.from) : undefined
    const to = query.to ? new Date(query.to) : undefined

    const where = {
      ...(type ? { type: type as any } : {}),
      ...(vehicleId ? { vehicleId } : {}),
      ...(driverId ? { driverId } : {}),
      ...(from || to
        ? {
            date: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          }
        : {}),
    }

    const [data, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
        include: {
          vehicle: { select: { plate: true, brand: true, model: true } },
          driver: { select: { name: true } },
        },
      }),
      prisma.expense.count({ where }),
    ])

    return reply.send(buildPaginatedResponse(data, total, page, limit))
  })

  // POST /api/expenses
  app.post('/', auth, async (request, reply) => {
    const body = expenseSchema.parse(request.body)
    const expense = await prisma.expense.create({
      data: {
        vehicleId: body.vehicleId,
        driverId: body.driverId ?? null,
        type: body.type,
        amount: body.amount,
        date: new Date(body.date),
        description: body.description,
        receipt: body.receipt,
        notes: body.notes,
        createdById: request.user.id,
      },
      include: {
        vehicle: { select: { plate: true, brand: true, model: true } },
        driver: { select: { name: true } },
      },
    })
    return reply.code(201).send(expense)
  })

  // GET /api/expenses/:id
  app.get('/:id', auth, async (request, reply) => {
    const { id } = request.params as { id: string }
    const expense = await prisma.expense.findUnique({
      where: { id },
      include: {
        vehicle: { select: { plate: true, brand: true, model: true } },
        driver: { select: { name: true } },
      },
    })
    if (!expense) return reply.code(404).send({ message: 'Despesa não encontrada' })
    return reply.send(expense)
  })

  // PUT /api/expenses/:id
  app.put('/:id', adminOrManager, async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = expenseSchema.partial().parse(request.body)
    const data: any = { ...body }
    if (body.date) data.date = new Date(body.date)
    const expense = await prisma.expense.update({
      where: { id },
      data,
      include: {
        vehicle: { select: { plate: true, brand: true, model: true } },
        driver: { select: { name: true } },
      },
    })
    return reply.send(expense)
  })

  // DELETE /api/expenses/:id
  app.delete('/:id', adminOrManager, async (request, reply) => {
    const { id } = request.params as { id: string }
    await prisma.expense.delete({ where: { id } })
    return reply.code(204).send()
  })
}
