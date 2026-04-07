import Fastify from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import jwt from '@fastify/jwt'
import sensible from '@fastify/sensible'

import { env } from './config/env'
import { prisma } from './config/database'
import { registerErrorHandler } from './shared/utils/errorHandler'
import { startAlertCron } from './services/alert.service'

import { authRoutes } from './modules/auth/auth.routes'
import { vehiclesRoutes } from './modules/vehicles/vehicles.routes'
import { driversRoutes } from './modules/drivers/drivers.routes'
import { expensesRoutes } from './modules/expenses/expenses.routes'
import { maintenancesRoutes } from './modules/maintenances/maintenances.routes'
import { documentsRoutes } from './modules/documents/documents.routes'
import { alertsRoutes } from './modules/alerts/alerts.routes'
import { dashboardRoutes } from './modules/dashboard/dashboard.routes'
import { usersRoutes } from './modules/users/users.routes'

// ── JWT type augmentation ──────────────────────────────────────────────────────
declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { id: string; email: string; role: string }
    user: { id: string; email: string; role: string }
  }
}

async function bootstrap() {
  const app = Fastify({
    logger: env.NODE_ENV === 'development',
  })

  // ── Plugins ────────────────────────────────────────────────────────────────
  await app.register(helmet, { contentSecurityPolicy: false })
  await app.register(cors, { origin: env.CORS_ORIGIN, credentials: true })
  await app.register(jwt, { secret: env.JWT_SECRET })
  await app.register(sensible)

  // ── Error handler ──────────────────────────────────────────────────────────
  registerErrorHandler(app)

  // ── Health check ───────────────────────────────────────────────────────────
  app.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: env.NODE_ENV,
  }))

  // ── API routes ─────────────────────────────────────────────────────────────
  await app.register(authRoutes, { prefix: '/api/auth' })
  await app.register(vehiclesRoutes, { prefix: '/api/vehicles' })
  await app.register(driversRoutes, { prefix: '/api/drivers' })
  await app.register(expensesRoutes, { prefix: '/api/expenses' })
  await app.register(maintenancesRoutes, { prefix: '/api/maintenances' })
  await app.register(documentsRoutes, { prefix: '/api/documents' })
  await app.register(alertsRoutes, { prefix: '/api/alerts' })
  await app.register(dashboardRoutes, { prefix: '/api/dashboard' })
  await app.register(usersRoutes, { prefix: '/api/users' })

  // ── Graceful shutdown ──────────────────────────────────────────────────────
  const shutdown = async (signal: string) => {
    console.info(`\nReceived ${signal}, shutting down gracefully...`)
    await app.close()
    await prisma.$disconnect()
    process.exit(0)
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))

  // ── Start ──────────────────────────────────────────────────────────────────
  try {
    await app.listen({ port: env.PORT, host: '0.0.0.0' })
    console.info(`✓ Server running on http://0.0.0.0:${env.PORT}`)
    console.info(`✓ Health check: http://0.0.0.0:${env.PORT}/health`)

    startAlertCron()
  } catch (err) {
    console.error('Failed to start server:', err)
    process.exit(1)
  }
}

bootstrap()
