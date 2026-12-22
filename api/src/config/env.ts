import { z } from 'zod'

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(1).optional(),
  PORT: z.coerce.number().default(4000),
  UPLOAD_DIR: z.string().default('/data/uploads'),
  TRIAGE_INTERVAL_MS: z.coerce.number().default(2000),
  AI_MODE: z.string().default('fake'),
  OPENAI_API_KEY: z.string().optional(),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
})

const parsed = schema.parse(process.env)

// Fora de development/test a chave de assinatura precisa vir do ambiente (npm run up gera
// .balcao/key por cópia). O valor fixo só existe para desenvolvimento e testes locais.
if (parsed.NODE_ENV === 'production' && !parsed.JWT_SECRET) {
  throw new Error('JWT_SECRET é obrigatório com NODE_ENV=production')
}

export const env = { ...parsed, JWT_SECRET: parsed.JWT_SECRET ?? 'dev-secret' }
