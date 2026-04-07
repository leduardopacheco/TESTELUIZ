import { FastifyInstance } from 'fastify'
import { authenticate } from '../../shared/middleware/authenticate'
import { getAlerts } from '../../services/alert.service'

export async function alertsRoutes(app: FastifyInstance): Promise<void> {
  const auth = { preHandler: [authenticate] }

  // GET /api/alerts?days=30
  app.get('/', auth, async (request, reply) => {
    const query = request.query as Record<string, string>
    const days = query.days ? parseInt(query.days) : 30
    const alerts = await getAlerts(days)
    return reply.send({ data: alerts, total: alerts.length })
  })

  // GET /api/alerts/count
  app.get('/count', auth, async (request, reply) => {
    const alerts = await getAlerts(30)
    const count = {
      total: alerts.length,
      critical: alerts.filter((a) => a.severity === 'CRITICAL').length,
      warning: alerts.filter((a) => a.severity === 'WARNING').length,
      info: alerts.filter((a) => a.severity === 'INFO').length,
    }
    return reply.send(count)
  })
}
