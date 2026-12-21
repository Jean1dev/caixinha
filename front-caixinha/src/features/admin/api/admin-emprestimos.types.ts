import type { LoansForApprove } from '@/types/types'

export type SituacaoEmprestimo =
  | 'AGUARDANDO_APROVACAO'
  | 'RECUSADO'
  | 'EM_ABERTO'
  | 'QUITADO'

export type AdminStatusFiltro = 'abertos' | 'quitados' | 'todos'

export interface AdminEmprestimo extends LoansForApprove {
  memberEmail: string | null
  situacao: SituacaoEmprestimo
  refusedReason: string | null
}

export interface AdminResumo {
  emAberto: number
  quitados: number
  aguardandoAprovacao: number
  atrasados: number
  valorEmprestado: number
  valorTotal: number
  valorRecebido: number
  valorAReceber: number
}

export interface AdminCaixinhaEmprestimos {
  id: string
  name: string
  totalMembers: number
  resumo: AdminResumo
  emprestimos: AdminEmprestimo[]
}

export interface AdminEmprestimosResponse {
  caixinhas: AdminCaixinhaEmprestimos[]
  resumo: AdminResumo
}

export class AdminForbiddenError extends Error {
  constructor() {
    super('Acesso restrito a administradores')
    this.name = 'AdminForbiddenError'
  }
}
