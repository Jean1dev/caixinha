const { ObjectId } = require('mongodb')
const middleware = require('../utils/middleware')
const { connect, find } = require('../v2/mongo-operations')
const mapLoan = require('../utils/map-loan')

const SITUACOES = {
    AGUARDANDO_APROVACAO: 'AGUARDANDO_APROVACAO',
    RECUSADO: 'RECUSADO',
    EM_ABERTO: 'EM_ABERTO',
    QUITADO: 'QUITADO'
}

// status filter -> situacoes it keeps
const STATUS_FILTER = {
    abertos: [SITUACOES.EM_ABERTO],
    quitados: [SITUACOES.QUITADO],
    todos: Object.values(SITUACOES)
}

function badRequest(message) {
    const error = new Error(message)
    error.status = 400
    return error
}

function situacaoDoEmprestimo(loan) {
    if (loan.isPaidOff) return SITUACOES.QUITADO
    if (loan.refusedReason) return SITUACOES.RECUSADO
    if (!loan.approved) return SITUACOES.AGUARDANDO_APROVACAO
    return SITUACOES.EM_ABERTO
}

function round2(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100
}

function resumo(emprestimos) {
    const ativos = emprestimos.filter(e =>
        e.situacao === SITUACOES.EM_ABERTO || e.situacao === SITUACOES.QUITADO
    )

    return {
        emAberto: emprestimos.filter(e => e.situacao === SITUACOES.EM_ABERTO).length,
        quitados: emprestimos.filter(e => e.situacao === SITUACOES.QUITADO).length,
        aguardandoAprovacao: emprestimos.filter(e => e.situacao === SITUACOES.AGUARDANDO_APROVACAO).length,
        atrasados: emprestimos.filter(e => e.situacao === SITUACOES.EM_ABERTO && e.isOverdue).length,
        valorEmprestado: round2(ativos.reduce((sum, e) => sum + e.valueRequested, 0)),
        valorTotal: round2(ativos.reduce((sum, e) => sum + e.totalValue, 0)),
        valorRecebido: round2(ativos.reduce((sum, e) => sum + e.totalPaid, 0)),
        valorAReceber: round2(ativos.reduce((sum, e) => sum + e.remainingAmount, 0))
    }
}

function mapCaixinha(caixinha, situacoesPermitidas) {
    const emprestimos = (caixinha.loans || [])
        .map(loan => ({
            ...mapLoan(loan, caixinha),
            memberEmail: loan.member?.email || null,
            situacao: situacaoDoEmprestimo(loan),
            refusedReason: loan.refusedReason?.reason || null
        }))
        .filter(e => situacoesPermitidas.includes(e.situacao))
        .sort((a, b) => toTime(b) - toTime(a))

    return {
        id: caixinha._id?.toString?.() || caixinha.id?.toString?.(),
        name: caixinha.name,
        totalMembers: (caixinha.members || []).length,
        resumo: resumo(emprestimos),
        emprestimos
    }
}

function toTime(emprestimo) {
    const [day, month, year] = (emprestimo.date || '').split('/').map(Number)
    return year ? Date.UTC(year, month - 1, day) : 0
}

async function adminEmprestimos(context, req) {
    const { caixinhaId, status = 'todos' } = req.query || {}

    const situacoesPermitidas = STATUS_FILTER[status]
    if (!situacoesPermitidas) {
        throw badRequest(`status invalido: use ${Object.keys(STATUS_FILTER).join(', ')}`)
    }

    let filter = {}
    if (caixinhaId) {
        if (!ObjectId.isValid(caixinhaId)) {
            throw badRequest('caixinhaId invalido')
        }
        filter = { _id: new ObjectId(caixinhaId) }
    }

    await connect()
    const caixinhas = await find('caixinhas', filter)

    const result = caixinhas
        .map(c => mapCaixinha(c, situacoesPermitidas))
        .sort((a, b) => (a.name || '').localeCompare(b.name || ''))

    context.res = {
        body: {
            caixinhas: result,
            resumo: resumo(result.flatMap(c => c.emprestimos))
        }
    }
}

module.exports = async (context, req) => await middleware(context, req, adminEmprestimos)
