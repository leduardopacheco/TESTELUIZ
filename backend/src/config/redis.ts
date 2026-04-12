import Redis from 'ioredis'
import { env } from './env'

export const redis = env.REDIS_URL
  ? new Redis(env.REDIS_URL, { maxRetriesPerRequest: 3, lazyConnect: true })
  : null

if (redis) {
  redis.on('connect', () => console.info('✓ Redis connected'))
  redis.on('error', (err) => console.error('Redis connection error:', err.message))
} else {
  console.info('ℹ Redis not configured — skipping')
}
