import useSWR from 'swr'
import { useSession } from 'next-auth/react'
import { adminEmprestimosKey, fetchAdminEmprestimos } from '../api/admin-emprestimos.api'
import {
  AdminForbiddenError,
  type AdminEmprestimosResponse,
  type AdminStatusFiltro,
} from '../api/admin-emprestimos.types'

export function useAdminEmprestimos(status: AdminStatusFiltro = 'todos', caixinhaId?: string) {
  const { status: sessionStatus } = useSession()
  const canFetch = sessionStatus === 'authenticated'

  const { data, error, isLoading, mutate } = useSWR<AdminEmprestimosResponse>(
    canFetch ? adminEmprestimosKey(status, caixinhaId) : null,
    () => fetchAdminEmprestimos(status, caixinhaId),
    {
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
      shouldRetryOnError: (err) => !(err instanceof AdminForbiddenError),
      keepPreviousData: true,
    }
  )

  return {
    data,
    isLoading: sessionStatus === 'loading' || (canFetch && isLoading && !data),
    forbidden: sessionStatus === 'unauthenticated' || error instanceof AdminForbiddenError,
    error: error instanceof AdminForbiddenError ? undefined : error,
    refresh: mutate,
  }
}
