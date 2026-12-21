import type { NextApiRequest, NextApiResponse } from 'next'
import axios from 'axios'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import { CAIXINHA_SERVICE } from '@/constants/ApiConts'
import { isAdminEmail } from '@/features/admin/server/is-admin'

// A function admin-emprestimos responde na rota gestao-emprestimos: rotas que
// começam com "admin" são reservadas pelo host do Azure Functions.
function getBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_URL || CAIXINHA_SERVICE).replace(/\/$/, '')
}

function firstQueryValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ message: 'Method not allowed' })
  }

  const session = await getServerSession(req, res, authOptions)
  if (!session?.user?.email) {
    return res.status(401).json({ message: 'Não autenticado' })
  }
  if (!isAdminEmail(session.user.email)) {
    return res.status(403).json({ message: 'Acesso restrito a administradores' })
  }

  const code = process.env.CAIXINHA_ADMIN_CODE
  if (!code) {
    return res.status(500).json({ message: 'CAIXINHA_ADMIN_CODE não configurado' })
  }

  const params: Record<string, string> = { code }
  const status = firstQueryValue(req.query.status)
  const caixinhaId = firstQueryValue(req.query.caixinhaId)
  if (status) params.status = status
  if (caixinhaId) params.caixinhaId = caixinhaId

  try {
    const { data, status: httpStatus } = await axios.get(`${getBaseUrl()}/gestao-emprestimos`, {
      params,
      timeout: 25_000,
      validateStatus: () => true,
    })

    if (httpStatus >= 200 && httpStatus < 300) {
      res.setHeader('Cache-Control', 'private, no-store')
      return res.status(200).json(data ?? {})
    }

    const msg =
      data && typeof data === 'object' && 'message' in data
        ? String((data as { message: unknown }).message)
        : 'Erro ao carregar empréstimos'
    return res.status(httpStatus).json({ message: msg })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Erro ao carregar empréstimos'
    return res.status(502).json({ message: msg })
  }
}
