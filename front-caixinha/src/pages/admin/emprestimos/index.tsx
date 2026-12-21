import { useEffect, useMemo, useState } from 'react'
import {
  Box,
  Card,
  Container,
  InputAdornment,
  MenuItem,
  OutlinedInput,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import AccountBalance from '@mui/icons-material/AccountBalance'
import Paid from '@mui/icons-material/Paid'
import HourglassTop from '@mui/icons-material/HourglassTop'
import WarningAmber from '@mui/icons-material/WarningAmber'
import SearchIcon from '@mui/icons-material/Search'
import LockOutlined from '@mui/icons-material/LockOutlined'
import Layout from '@/components/Layout'
import { Seo } from '@/components/Seo'
import CenteredCircularProgress from '@/components/CenteredCircularProgress'
import { StatCard } from '@/components/meus-emprestimos/stat-card'
import { AdminEmprestimosTable } from '@/components/admin/admin-emprestimos-table'
import { useAdminEmprestimos } from '@/features/admin/hooks/useAdminEmprestimos'
import { brl } from '@/features/caixinha/utils/flatten-emprestimos'
import type {
  AdminCaixinhaEmprestimos,
  AdminStatusFiltro,
} from '@/features/admin/api/admin-emprestimos.types'

const TODAS = '__todas__'

const SemAcesso = () => (
  <Box sx={{ textAlign: 'center', py: 10, color: 'text.secondary' }}>
    <LockOutlined sx={{ fontSize: 48, mb: 2 }} />
    <Typography variant="h6" sx={{ color: 'text.primary', mb: 1 }}>
      Acesso restrito
    </Typography>
    <Typography>Esta página é exclusiva para administradores.</Typography>
  </Box>
)

const CaixinhaSection = ({
  c,
  geral,
}: {
  c: AdminCaixinhaEmprestimos
  geral: AdminCaixinhaEmprestimos['resumo']
}) => (
  <Card sx={{ p: 3, borderRadius: 5, boxShadow: '0 5px 22px rgba(0,0,0,0.08)' }}>
    <Stack
      direction={{ xs: 'column', md: 'row' }}
      justifyContent="space-between"
      alignItems={{ xs: 'flex-start', md: 'center' }}
      spacing={1}
      sx={{ mb: 2 }}
    >
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          {c.name}
        </Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
          {c.totalMembers} membro(s) · {geral.emAberto} em aberto · {geral.quitados} quitado(s)
          {geral.aguardandoAprovacao > 0 && ` · ${geral.aguardandoAprovacao} aguardando aprovação`}
          {geral.atrasados > 0 && ` · ${geral.atrasados} atrasado(s)`}
        </Typography>
      </Box>
      <Stack direction="row" spacing={3}>
        <Box>
          <Typography variant="overline" sx={{ color: 'text.secondary' }}>
            Recebido
          </Typography>
          <Typography sx={{ fontWeight: 600 }}>{brl(geral.valorRecebido)}</Typography>
        </Box>
        <Box>
          <Typography variant="overline" sx={{ color: 'text.secondary' }}>
            A receber
          </Typography>
          <Typography sx={{ fontWeight: 600 }}>{brl(geral.valorAReceber)}</Typography>
        </Box>
      </Stack>
    </Stack>
    <AdminEmprestimosTable emprestimos={c.emprestimos} />
  </Card>
)

const Page = () => {
  const [status, setStatus] = useState<AdminStatusFiltro>('abertos')
  const [caixinhaId, setCaixinhaId] = useState<string>(TODAS)
  const [query, setQuery] = useState('')

  // The box list always comes from the unfiltered request so the selector keeps every box.
  const todas = useAdminEmprestimos('todos')
  const { data, isLoading, forbidden, error } = useAdminEmprestimos(
    status,
    caixinhaId === TODAS ? undefined : caixinhaId
  )

  const caixinhasDisponiveis = useMemo(
    () => (todas.data?.caixinhas ?? []).map((c) => ({ id: c.id, name: c.name })),
    [todas.data]
  )

  useEffect(() => {
    if (caixinhaId !== TODAS && todas.data && !todas.data.caixinhas.some((c) => c.id === caixinhaId)) {
      setCaixinhaId(TODAS)
    }
  }, [caixinhaId, todas.data])

  const caixinhas = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (data?.caixinhas ?? [])
      .map((c) => ({
        ...c,
        emprestimos: q
          ? c.emprestimos.filter(
              (e) =>
                e.memberName?.toLowerCase().includes(q) ||
                e.memberEmail?.toLowerCase().includes(q) ||
                e.description?.toLowerCase().includes(q)
            )
          : c.emprestimos,
      }))
      .filter((c) => c.emprestimos.length > 0 || (!q && caixinhaId !== TODAS))
  }, [data, query, caixinhaId])

  if (forbidden || todas.forbidden) return <SemAcesso />
  if (isLoading || todas.isLoading) return <CenteredCircularProgress />

  const resumo = data?.resumo

  return (
    <Box component="main" sx={{ flexGrow: 1, minHeight: '100vh', py: 5 }}>
      <Container maxWidth="xl">
        <Typography variant="overline" sx={{ color: 'text.secondary', letterSpacing: '.5px' }}>
          Admin
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5, mb: 3 }}>
          Gestão de empréstimos
        </Typography>

        {resumo && (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 2.5,
              mb: 3,
            }}
          >
            <StatCard over="Total emprestado" value={brl(resumo.valorEmprestado)} Icon={AccountBalance} />
            <StatCard over="Recebido" value={brl(resumo.valorRecebido)} Icon={Paid} />
            <StatCard over="A receber" value={brl(resumo.valorAReceber)} Icon={HourglassTop} />
            <StatCard over="Em atraso" value={String(resumo.atrasados)} Icon={WarningAmber} />
          </Box>
        )}

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 3 }} alignItems={{ md: 'center' }}>
          <TextField
            select
            size="small"
            label="Caixinha"
            value={caixinhaId}
            onChange={(e) => setCaixinhaId(e.target.value)}
            sx={{ minWidth: 240, bgcolor: 'background.paper' }}
          >
            <MenuItem value={TODAS}>Todas as caixinhas</MenuItem>
            {caixinhasDisponiveis.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.name}
              </MenuItem>
            ))}
          </TextField>
          <ToggleButtonGroup
            exclusive
            size="small"
            color="primary"
            value={status}
            onChange={(_, v) => v && setStatus(v)}
          >
            <ToggleButton value="abertos">Em aberto</ToggleButton>
            <ToggleButton value="quitados">Quitados</ToggleButton>
            <ToggleButton value="todos">Todos</ToggleButton>
          </ToggleButtonGroup>
          <OutlinedInput
            size="small"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por membro, e-mail ou descrição..."
            startAdornment={
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            }
            sx={{ flex: 1, borderRadius: 2, bgcolor: 'background.paper' }}
          />
        </Stack>

        {error && (
          <Typography sx={{ color: 'error.main', mb: 2 }}>
            {error.message || 'Erro ao carregar empréstimos'}
          </Typography>
        )}

        <Stack spacing={3}>
          {caixinhas.map((c) => (
            <CaixinhaSection
              key={c.id}
              c={c}
              geral={todas.data?.caixinhas.find((t) => t.id === c.id)?.resumo ?? c.resumo}
            />
          ))}
          {!error && caixinhas.length === 0 && (
            <Typography sx={{ color: 'text.secondary', textAlign: 'center', py: 6 }}>
              Nenhum empréstimo encontrado.
            </Typography>
          )}
        </Stack>
      </Container>
    </Box>
  )
}

export default function AdminEmprestimos() {
  return (
    <Layout>
      <Seo title="Admin · Gestão de empréstimos" />
      <Page />
    </Layout>
  )
}
