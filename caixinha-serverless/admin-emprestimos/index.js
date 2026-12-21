const { ObjectId } = require('mongodb')
const { Box } = require('caixinha-core/dist/src')
const { ReportLoansByBox } = require('caixinha-core/dist/src/useCase')
const middleware = require('../utils/middleware')
const { connect, find } = require('../v2/mongo-operations')
const { formatDate, moneyValue } = require('../utils/loan-schedule')

// caixinha-core situation -> situacao exposed to the front-end
const SITUACAO = {
    OPEN: 'EM_ABERTO',
    PAID_OFF: 'QUITADO',
    PENDING_APPROVAL: 'AGUARDANDO_APROVACAO',
    REFUSED: 'RECUSADO'
}

// status filter -> caixinha-core situations it keeps
const STATUS_FILTER = {
    abertos: ['OPEN'],
    quitados: ['PAID_OFF'],
    todos: Object.keys(SITUACAO)
}

const RESUMO_VAZIO = {
    emAberto: 0,
    quitados: 0,
    aguardandoAprovacao: 0,
    atrasados: 0,
    valorEmprestado: 0,
    valorTotal: 0,
    valorRecebido: 0,
    valorAReceber: 0
}

function badRequest(message) {
    const error = new Error(message)
    error.status = 400
    return error
}

function round2(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100
}

function toResumo(summary) {
    return {
        emAberto: summary.open,
        quitados: summary.paidOff,
        aguardandoAprovacao: summary.pendingApproval,
        atrasados: summary.overdue,
        valorEmprestado: summary.valueRequested,
        valorTotal: summary.totalValue,
        valorRecebido: summary.totalPaid,
        valorAReceber: summary.remainingAmount
    }
}

function somaResumos(resumos) {
    return resumos.reduce((acc, r) => {
        const out = {}
        for (const key of Object.keys(RESUMO_VAZIO)) {
            out[key] = round2(acc[key] + r[key])
        }
        return out
    }, { ...RESUMO_VAZIO })
}

function toEmprestimo(item, rawLoan, caixinha) {
    return {
        uid: item.uid,
        memberName: item.memberName,
        memberEmail: item.memberEmail,
        description: item.description,
        date: formatDate(item.date),
        situacao: SITUACAO[item.situation],
        refusedReason: item.refusedReason,
        approved: item.situation === 'OPEN' || item.situation === 'PAID_OFF',
        isPaidOff: item.situation === 'PAID_OFF',
        approvals: rawLoan?.approvals,
        requiredNumberOfApprovals: rawLoan?.requiredNumberOfApprovals,
        interest: moneyValue(rawLoan?.interest),
        fees: moneyValue(rawLoan?.fees),
        valueRequested: item.valueRequested,
        totalValue: item.totalValue,
        totalPaid: item.totalPaid,
        remainingAmount: item.remainingAmount,
        parcelas: item.installmentsCount,
        paidInstallments: item.paidInstallments,
        nextBillingDate: item.nextBillingDate ? formatDate(item.nextBillingDate) : null,
        isOverdue: item.isOverdue,
        overdueDays: item.overdueDays,
        caixinha: caixinha.name,
        caixinhaId: caixinha._id?.toString?.(),
        billingDates: item.installments.map(installment => ({
            valor: installment.value,
            data: formatDate(installment.billingDate),
            paidAmount: installment.paidAmount,
            status: installment.status
        }))
    }
}

function mapCaixinha(caixinha, situations, today) {
    const report = ReportLoansByBox(Box.fromJson(caixinha), { today, situations })
    const rawLoans = new Map((caixinha.loans || []).map(loan => [loan.uid, loan]))

    return {
        id: caixinha._id?.toString?.(),
        name: caixinha.name,
        totalMembers: (caixinha.members || []).length,
        resumo: toResumo(report.summary),
        emprestimos: report.loans.map(item => toEmprestimo(item, rawLoans.get(item.uid), caixinha))
    }
}

async function adminEmprestimos(context, req) {
    const { caixinhaId, status = 'todos' } = req.query || {}

    const situations = STATUS_FILTER[status]
    if (!situations) {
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
    const today = new Date()

    const result = caixinhas
        .map(c => mapCaixinha(c, situations, today))
        .sort((a, b) => (a.name || '').localeCompare(b.name || ''))

    context.res = {
        body: {
            caixinhas: result,
            resumo: somaResumos(result.map(c => c.resumo))
        }
    }
}

module.exports = async (context, req) => await middleware(context, req, adminEmprestimos)
