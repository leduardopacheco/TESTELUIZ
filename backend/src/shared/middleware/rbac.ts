import { FastifyRequest, FastifyReply } from 'fastify'

export type UserRole = 'ADMIN' | 'MANAGER' | 'OPERATOR'

/**
 * Role-based access control middleware factory.
 * Usage: { preHandler: [authenticate, authorize('ADMIN', 'MANAGER')] }
 */
export function authorize(...roles: UserRole[]) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const userRole = request.user?.role as UserRole | undefined

    if (!userRole || !roles.includes(userRole)) {
      reply.code(403).send({
        error: 'Forbidden',
        message: 'You do not have permission to perform this action',
      })
    }
  }
}
