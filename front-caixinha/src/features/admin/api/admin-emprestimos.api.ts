import {
  AdminForbiddenError,
  type AdminEmprestimosResponse,
  type AdminStatusFiltro,
} from './admin-emprestimos.types'

export function adminEmprestimosKey(status: AdminStatusFiltro, caixinhaId?: string) {
  return ['admin', 'emprestimos', status, caixinhaId ?? ''] as const
}

// Always goes through the Next.js API route, which checks the session against
// ADMIN_EMAILS and holds the Azure Function key.
export async function fetchAdminEmprestimos(
  status: AdminStatusFiltro,
  caixinhaId?: string
): Promise<AdminEmprestimosResponse> {
  const params = new URLSearchParams({ status })
  if (caixinhaId) params.set('caixinhaId', caixinhaId)

  const res = await fetch(`/api/admin/emprestimos?${params.toString()}`)
  if (res.status === 401 || res.status === 403) {
    throw new AdminForbiddenError()
  }
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(typeof json?.message === 'string' ? json.message : 'Erro ao carregar empréstimos')
  }
  return json as AdminEmprestimosResponse
}
