import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../../config/database'
import { authenticate } from '../../shared/middleware/authenticate'
import { authorize } from '../../shared/middleware/rbac'
import { parsePagination, buildPaginatedResponse } from '../../shared/utils/pagination'

const documentSchema = z.object({
  ownerType: z.enum(['VEHICLE', 'DRIVER']),
  vehicleId: z.string().uuid().optional().nullable(),
  driverId: z.string().uuid().optional().nullable(),
  type: z.string().min(1).max(100),
  name: z.string().max(200).optional(),
  number: z.string().max(50).optional(),
  issueDate: z.string().datetime().optional().nullable(),
  expiryDate: z.string().datetime(),
  fileUrl: z.string().url().optional().nullable(),
  notes: z.string().optional(),
})

export async function documentsRoutes(app: FastifyInstance): Promise<void> {
  const auth = { preHandler: [authenticate] }
  const adminOrManager = { preHandler: [authenticate, authorize('ADMIN', 'MANAGER')] }

  // GET /api/documents
  app.get('/', auth, async (request, reply) => {
    const query = request.query as Record<string, string>
    const { page, limit, skip } = parsePagination(query)
    const ownerType = query.ownerType as string | undefined
    const vehicleId = query.vehicleId as string | undefined
    const driverId = query.driverId as string | undefined
    const expiringInDays = query.expiringInDays ? parseInt(query.expiringInDays) : undefined

    const now = new Date()
    const where = {
      ...(ownerType ? { ownerType: ownerType as any } : {}),
      ...(vehicleId ? { vehicleId } : {}),
      ...(driverId ? { driverId } : {}),
      ...(expiringInDays != null
        ? {
            expiryDate: {
              gte: now,
              lte: new Date(now.getTime() + expiringInDays * 86400000),
            },
          }
        : {}),
    }

    const [data, total] = await Promise.all([
      prisma.document.findMany({ where, skip, take: limit, orderBy: { expiryDate: 'asc' } }),
      prisma.document.count({ where }),
    ])

    return reply.send(buildPaginatedResponse(data, total, page, limit))
  })

  // POST /api/documents
  app.post('/', adminOrManager, async (request, reply) => {
    const body = documentSchema.parse(request.body)
    const document = await prisma.document.create({
      data: {
        ownerType: body.ownerType,
        vehicleId: body.vehicleId ?? null,
        driverId: body.driverId ?? null,
        type: body.type,
        name: body.name,
        number: body.number,
        issueDate: body.issueDate ? new Date(body.issueDate) : null,
        expiryDate: new Date(body.expiryDate),
        fileUrl: body.fileUrl ?? null,
        notes: body.notes,
      },
    })
    return reply.code(201).send(document)
  })

  // GET /api/documents/:id
  app.get('/:id', auth, async (request, reply) => {
    const { id } = request.params as { id: string }
    const document = await prisma.document.findUnique({ where: { id } })
    if (!document) return reply.code(404).send({ message: 'Documento não encontrado' })
    return reply.send(document)
  })

  // PUT /api/documents/:id
  app.put('/:id', adminOrManager, async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = documentSchema.partial().parse(request.body)
    const data: any = { ...body }
    if (body.issueDate) data.issueDate = new Date(body.issueDate)
    if (body.expiryDate) data.expiryDate = new Date(body.expiryDate)
    const document = await prisma.document.update({ where: { id }, data })
    return reply.send(document)
  })

  // DELETE /api/documents/:id
  app.delete('/:id', adminOrManager, async (request, reply) => {
    const { id } = request.params as { id: string }
    await prisma.document.delete({ where: { id } })
    return reply.code(204).send()
  })
}
