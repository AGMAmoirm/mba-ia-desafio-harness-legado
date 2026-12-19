import { probe, statistics } from '../repositories/reports'

export async function health() {
  await probe()
  return { status: 'ok', db: 'ok' }
}

export function summary() {
  return statistics()
}
