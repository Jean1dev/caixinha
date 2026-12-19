import { Fragment, useState } from 'react'
import {
  Box,
  Collapse,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material'
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUp from '@mui/icons-material/KeyboardArrowUp'
import OpenInNew from '@mui/icons-material/OpenInNew'
import { useRouter } from 'next/router'
import { brl } from '@/features/caixinha/utils/flatten-emprestimos'
import { LoanProgress } from '@/components/meus-emprestimos/loan-progress'
import type { AdminEmprestimo } from '@/features/admin/api/admin-emprestimos.types'
import { ParcelaChip, SituacaoChip } from './situacao-chip'

function parcelasPagas(e: AdminEmprestimo) {
  const total = e.billingDates?.length || e.parcelas || 1
  const pagas = e.isPaidOff ? total : e.paidInstallments ?? 0
  return { total, pagas }
}

const ParcelasDetalhe = ({ e }: { e: AdminEmprestimo }) => {
  const parcelas = e.billingDates ?? []
  const pagas = parcelas.filter((p) => p.status === 'paid').length
  return (
    <Box sx={{ py: 2, px: { xs: 0, md: 2 } }}>
      <Typography sx={{ fontWeight: 600, fontSize: 14, mb: 0.5 }}>
        Parcelas — {pagas} paga(s), {parcelas.length - pagas} faltante(s)
      </Typography>
      {e.description && (
        <Typography sx={{ color: 'text.secondary', fontSize: 13, mb: 1 }}>
          “{e.description}”
        </Typography>
      )}
      {e.refusedReason && (
        <Typography sx={{ color: 'error.main', fontSize: 13, mb: 1 }}>
          Motivo da recusa: {e.refusedReason}
        </Typography>
      )}
      {parcelas.length === 0 ? (
        <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>Sem parcelas geradas.</Typography>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>#</TableCell>
              <TableCell>Vencimento</TableCell>
              <TableCell align="right">Valor</TableCell>
              <TableCell align="right">Pago</TableCell>
              <TableCell align="right">Falta</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {parcelas.map((p, i) => {
              const valor = p.valor ?? 0
              const pago = p.paidAmount ?? 0
              return (
                <TableRow key={i}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{p.data ?? '—'}</TableCell>
                  <TableCell align="right">{brl(valor)}</TableCell>
                  <TableCell align="right">{brl(pago)}</TableCell>
                  <TableCell align="right">{brl(Math.max(valor - pago, 0))}</TableCell>
                  <TableCell>
                    <ParcelaChip status={p.status} />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </Box>
  )
}

const Linha = ({ e }: { e: AdminEmprestimo }) => {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { total, pagas } = parcelasPagas(e)
  const totalValue = e.totalValue ?? e.valueRequested
  const pct = totalValue > 0 ? ((e.totalPaid ?? 0) / totalValue) * 100 : 0

  return (
    <Fragment>
      <TableRow hover sx={{ '& > *': { borderBottom: open ? 'unset' : undefined } }}>
        <TableCell padding="checkbox">
          <IconButton size="small" aria-label="ver parcelas" onClick={() => setOpen((o) => !o)}>
            {open ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
          </IconButton>
        </TableCell>
        <TableCell>
          <Typography sx={{ fontWeight: 600, fontSize: 14 }}>{e.memberName}</Typography>
          {e.memberEmail && (
            <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>{e.memberEmail}</Typography>
          )}
        </TableCell>
        <TableCell>{e.date}</TableCell>
        <TableCell align="right">{brl(e.valueRequested)}</TableCell>
        <TableCell align="right">{brl(totalValue)}</TableCell>
        <TableCell align="right">{brl(e.totalPaid ?? 0)}</TableCell>
        <TableCell align="right">{brl(e.remainingAmount ?? 0)}</TableCell>
        <TableCell sx={{ minWidth: 120 }}>
          <Typography sx={{ fontSize: 13, mb: 0.5 }}>
            {pagas}/{total}
          </Typography>
          <LoanProgress pct={pct} color={e.isOverdue && !e.isPaidOff ? '#F04438' : '#6366F1'} />
        </TableCell>
        <TableCell>{e.isPaidOff ? '—' : e.nextBillingDate ?? '—'}</TableCell>
        <TableCell>
          <SituacaoChip situacao={e.situacao} atrasado={e.isOverdue} />
        </TableCell>
        <TableCell padding="checkbox">
          <Tooltip title="Abrir detalhes">
            <IconButton size="small" onClick={() => router.push(`/detalhes-emprestimo/${e.uid}`)}>
              <OpenInNew fontSize="small" />
            </IconButton>
          </Tooltip>
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell sx={{ py: 0 }} colSpan={11}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <ParcelasDetalhe e={e} />
          </Collapse>
        </TableCell>
      </TableRow>
    </Fragment>
  )
}

export const AdminEmprestimosTable = ({ emprestimos }: { emprestimos: AdminEmprestimo[] }) => {
  if (emprestimos.length === 0) {
    return (
      <Typography sx={{ color: 'text.secondary', fontSize: 14, py: 3, textAlign: 'center' }}>
        Nenhum empréstimo encontrado.
      </Typography>
    )
  }

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table size="small" sx={{ minWidth: 1000 }}>
        <TableHead>
          <TableRow>
            <TableCell padding="checkbox" />
            <TableCell>Membro</TableCell>
            <TableCell>Data</TableCell>
            <TableCell align="right">Solicitado</TableCell>
            <TableCell align="right">Total</TableCell>
            <TableCell align="right">Pago</TableCell>
            <TableCell align="right">Restante</TableCell>
            <TableCell>Parcelas</TableCell>
            <TableCell>Próx. venc.</TableCell>
            <TableCell>Situação</TableCell>
            <TableCell padding="checkbox" />
          </TableRow>
        </TableHead>
        <TableBody>
          {emprestimos.map((e) => (
            <Linha key={e.uid} e={e} />
          ))}
        </TableBody>
      </Table>
    </Box>
  )
}
