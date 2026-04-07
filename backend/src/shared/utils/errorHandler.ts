import { FastifyInstance, FastifyError, FastifyRequest, FastifyReply } from 'fastify'
import { ZodError } from 'zod'
import { Prisma } from '@prisma/client'

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler(
    (error: FastifyError | ZodError | Error, _request: FastifyRequest, reply: FastifyReply) => {
      // Zod validation error
      if (error instanceof ZodError) {
        return reply.code(422).send({
          error: 'Validation Error',
          message: 'Invalid request data',
          details: error.flatten().fieldErrors,
        })
      }

      // Prisma known request errors
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          return reply.code(409).send({
            error: 'Conflict',
            message: 'A record with this data already exists',
          })
        }
        if (error.code === 'P2025') {
          return reply.code(404).send({
            error: 'Not Found',
            message: 'Record not found',
          })
        }
      }

      // Fastify HTTP errors (statusCode present)
      const fastifyError = error as FastifyError
      if (fastifyError.statusCode) {
        return reply.code(fastifyError.statusCode).send({
          error: fastifyError.name,
          message: fastifyError.message,
        })
      }

      // Generic internal server error
      console.error('Unhandled error:', error)
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'An unexpected error occurred',
      })
    }
  )
}
