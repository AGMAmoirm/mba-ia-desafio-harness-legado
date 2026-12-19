import { userRepository } from '../repositories/user-repository'
import { ticketRepository } from '../repositories/ticket-repository'
import { attachmentRepository } from '../repositories/attachment-repository'
import { replyRepository } from '../repositories/reply-repository'
import { AuthService, serializeUser } from './auth-service'
import { AttachmentService } from './attachment-service'
import { TicketService } from './ticket-service'
import { suggestReply } from '../integrations/ai-client'
import type { CurrentUser } from '../domain/ticket'
import { ApplicationError } from '../domain/error'

export const authService = new AuthService(userRepository)
export const ticketService = new TicketService(ticketRepository, replyRepository)
export const attachmentService = new AttachmentService(attachmentRepository, ticketService)

export async function profile(id: string) {
  const user = await userRepository.findById(id)
  if (!user) throw new ApplicationError(401, 'unauthorized', 'Usuário não encontrado')
  return serializeUser(user)
}

export async function suggestion(user: CurrentUser, id: string) {
  if (user.role === 'customer') {
    throw new ApplicationError(403, 'forbidden', 'Só atendentes e admins podem pedir sugestão')
  }
  const ticket = await ticketService.getById(user, id)
  const customer = await userRepository.findById(ticket.customerId)
  return suggestReply({ customerName: customer?.name ?? 'cliente', title: ticket.title, description: ticket.description })
}
