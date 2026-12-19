import { z } from 'zod'

const schema = z.object({
  DATABASE_URL: z.string().min(1).default('postgresql://balcao:balcao@db/balcao'),
  JWT_SECRET: z.string().default('dev-secret'),
  PORT: z.coerce.number().default(4000),
  UPLOAD_DIR: z.string().default('/data/uploads'),
  TRIAGE_INTERVAL_MS: z.coerce.number().default(2000),
  AI_MODE: z.string().default('fake'),
  OPENAI_API_KEY: z.string().optional(),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
})

export const env = schema.parse(process.env)
