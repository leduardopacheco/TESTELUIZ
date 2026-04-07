import { FastifyInstance } from 'fastify'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '../../config/database'
import { authenticate } from '../../shared/middleware/authenticate'
import { authorize } from '../../shared/middleware/rbac'
import { parsePagination, buildPaginatedResponse } from '../../shared/utils/pagination'

const createUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.enum(['ADMIN', 'MANAGER', 'OPERATOR']).default('OPERATOR'),
})

const updateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'OPERATOR']).optional(),
  active: z.boolean().optional(),
  password: z.string().min(6).max(100).optional(),
})

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  createdAt: true,
  updatedAt: true,
}

export async function usersRoutes(app: FastifyInstance): Promise<void> {
  const adminOnly = { preHandler: [authenticate, authorize('ADMIN')] }

  // GET /api/users
  app.get('/', adminOnly, async (request, reply) => {
    const query = request.query as Record<string, string>
    const { page, limit, skip } = parsePagination(query)
    const search = query.search as string | undefined

    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}

    const [data, total] = await Promise.all([
      prisma.user.findMany({ where, skip, take: limit, orderBy: { name: 'asc' }, select: userSelect }),
      prisma.user.count({ where }),
    ])

    return reply.send(buildPaginatedResponse(data, total, page, limit))
  })

  // POST /api/users
  app.post('/', adminOnly, async (request, reply) => {
    const body = createUserSchema.parse(request.body)

    const existing = await prisma.user.findUnique({ where: { email: body.email } })
    if (existing) return reply.code(409).send({ message: 'E-mail já cadastrado' })

    const passwordHash = await bcrypt.hash(body.password, 12)
    const user = await prisma.user.create({
      data: { name: body.name, email: body.email, passwordHash, role: body.role },
      select: userSelect,
    })
    return reply.code(201).send(user)
  })

  // GET /api/users/:id
  app.get('/:id', adminOnly, async (request, reply) => {
    const { id } = request.params as { id: string }
    const user = await prisma.user.findUnique({ where: { id }, select: userSelect })
    if (!user) return reply.code(404).send({ message: 'Usuário não encontrado' })
    return reply.send(user)
  })

  // PUT /api/users/:id
  app.put('/:id', adminOnly, async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = updateUserSchema.parse(request.body)
    const { password, ...rest } = body
    const data: any = { ...rest }
    if (password) {
      data.passwordHash = await bcrypt.hash(password, 12)
    }
    const user = await prisma.user.update({ where: { id }, data, select: userSelect })
    return reply.send(user)
  })

  // DELETE /api/users/:id
  app.delete('/:id', adminOnly, async (request, reply) => {
    const { id } = request.params as { id: string }
    await prisma.user.update({ where: { id }, data: { active: false } })
    return reply.code(204).send()
  })
}
