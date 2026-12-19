import { Box } from '@mui/material'
import type { SituacaoEmprestimo } from '@/features/admin/api/admin-emprestimos.types'
import type { IBillingDate } from '@/types/types'

type PaletteKey = 'warning' | 'success' | 'primary' | 'error' | 'info'

const SITUACAO: Record<SituacaoEmprestimo | 'ATRASADO', { label: string; key: PaletteKey }> = {
  AGUARDANDO_APROVACAO: { label: 'Aguardando aprovação', key: 'warning' },
  RECUSADO: { label: 'Recusado', key: 'error' },
  EM_ABERTO: { label: 'Em aberto', key: 'success' },
  ATRASADO: { label: 'Atrasado', key: 'error' },
  QUITADO: { label: 'Quitado', key: 'primary' },
}

const PARCELA: Record<NonNullable<IBillingDate['status']>, { label: string; key: PaletteKey }> = {
  paid: { label: 'Paga', key: 'success' },
  partial: { label: 'Parcial', key: 'info' },
  pending: { label: 'A vencer', key: 'warning' },
  overdue: { label: 'Atrasada', key: 'error' },
}

const Chip = ({ label, paletteKey }: { label: string; paletteKey: PaletteKey }) => (
  <Box
    component="span"
    sx={{
      display: 'inline-flex',
      alignItems: 'center',
      bgcolor: `${paletteKey}.lightest`,
      color: `${paletteKey}.dark`,
      fontWeight: 600,
      fontSize: 12,
      borderRadius: 999,
      px: 1.25,
      py: 0.35,
      whiteSpace: 'nowrap',
      lineHeight: 1.4,
    }}
  >
    {label}
  </Box>
)

export const SituacaoChip = ({
  situacao,
  atrasado,
}: {
  situacao: SituacaoEmprestimo
  atrasado?: boolean
}) => {
  const cfg = situacao === 'EM_ABERTO' && atrasado ? SITUACAO.ATRASADO : SITUACAO[situacao]
  return <Chip label={cfg.label} paletteKey={cfg.key} />
}

export const ParcelaChip = ({ status }: { status?: IBillingDate['status'] }) => {
  const cfg = PARCELA[status ?? 'pending']
  return <Chip label={cfg.label} paletteKey={cfg.key} />
}
