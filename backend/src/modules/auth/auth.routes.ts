import { FastifyInstance } from 'fastify'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '../../config/database'
import { authenticate } from '../../shared/middleware/authenticate'

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.enum(['ADMIN', 'MANAGER', 'OPERATOR']).optional().default('OPERATOR'),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function authRoutes(app: FastifyInstance): Promise<void> {
  // POST /api/auth/register
  app.post('/register', async (request, reply) => {
    const body = registerSchema.parse(request.body)

    const existing = await prisma.user.findUnique({ where: { email: body.email } })
    if (existing) {
      return reply.code(409).send({ message: 'E-mail já cadastrado' })
    }

    const passwordHash = await bcrypt.hash(body.password, 12)
    const user = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        passwordHash,
        role: body.role,
      },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    })

    const token = app.jwt.sign({ id: user.id, email: user.email, role: user.role })
    return reply.code(201).send({ user, token })
  })

  // POST /api/auth/login
  app.post('/login', async (request, reply) => {
    const body = loginSchema.parse(request.body)

    const user = await prisma.user.findUnique({ where: { email: body.email } })
    if (!user || !user.active) {
      return reply.code(401).send({ message: 'Credenciais inválidas' })
    }

    const valid = await bcrypt.compare(body.password, user.passwordHash)
    if (!valid) {
      return reply.code(401).send({ message: 'Credenciais inválidas' })
    }

    const token = app.jwt.sign({ id: user.id, email: user.email, role: user.role })
    return reply.send({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      token,
    })
  })

  // GET /api/auth/me
  app.get('/me', { preHandler: [authenticate] }, async (request, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user.id },
      select: { id: true, name: true, email: true, role: true, active: true, createdAt: true, updatedAt: true },
    })
    if (!user) return reply.code(404).send({ message: 'Usuário não encontrado' })
    return reply.send({ user })
  })
}
