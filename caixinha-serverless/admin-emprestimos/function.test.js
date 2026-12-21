const mockFind = jest.fn()

jest.mock('../v2/mongo-operations', () => ({
    connect: jest.fn(() => Promise.resolve()),
    find: (...args) => mockFind(...args)
}))

const functionUnderTest = require('./index')

const BOX_ID = '646f538de5cd54cc6344ec69'

function loan(overrides) {
    return {
        approved: true,
        memberName: 'Jean',
        member: { name: 'Jean', email: 'jean@example.com' },
        approvals: 2,
        requiredNumberOfApprovals: 2,
        description: 'emprestimo',
        listOfMembersWhoHaveAlreadyApproved: [],
        remainingAmount: { value: 300 },
        interest: { value: 0 },
        fees: { value: 0 },
        valueRequested: { value: 300 },
        totalValue: { value: 300 },
        date: '2026-06-01T12:00:00.000Z',
        installments: 3,
        billingDates: [
            '2026-07-01T12:00:00.000Z',
            '2026-08-01T12:00:00.000Z',
            '2026-09-01T12:00:00.000Z'
        ],
        payments: [],
        ...overrides
    }
}

const box = {
    _id: { toString: () => BOX_ID },
    name: 'Caixinha da familia',
    members: [{ name: 'Jean', email: 'jean@example.com' }, { name: 'Ana', email: 'ana@example.com' }],
    currentBalance: { value: 1000 },
    deposits: [],
    loans: [
        loan({ uid: 'aberto', payments: [{ value: { value: 100 }, date: '2026-07-01T12:00:00.000Z' }] }),
        loan({
            uid: 'quitado',
            isPaidOff: true,
            date: '2026-01-01T12:00:00.000Z',
            payments: [{ value: { value: 300 }, date: '2026-02-01T12:00:00.000Z' }]
        }),
        loan({ uid: 'aguardando', approved: false, payments: [] }),
        loan({
            uid: 'recusado',
            approved: false,
            refusedReason: { reason: 'sem saldo', member: { name: 'Ana', email: 'ana@example.com' }, createdAt: '2026-06-02' }
        })
    ]
}

describe('admin-emprestimos', () => {
    beforeAll(() => {
        jest.useFakeTimers()
        jest.setSystemTime(new Date('2026-08-10T12:00:00.000Z'))
    })
    afterAll(() => jest.useRealTimers())
    beforeEach(() => mockFind.mockReset())

    it('lista todos os emprestimos da caixinha com situacao e parcelas', async () => {
        mockFind.mockResolvedValue([box])
        const context = { log: jest.fn() }

        await functionUnderTest(context, { query: { caixinhaId: BOX_ID } })

        expect(mockFind).toHaveBeenCalledWith('caixinhas', { _id: expect.anything() })
        const [caixinha] = context.res.body.caixinhas
        expect(caixinha).toMatchObject({ id: BOX_ID, name: 'Caixinha da familia', totalMembers: 2 })
        expect(caixinha.emprestimos.map(e => [e.uid, e.situacao])).toEqual([
            ['aberto', 'EM_ABERTO'],
            ['aguardando', 'AGUARDANDO_APROVACAO'],
            ['recusado', 'RECUSADO'],
            ['quitado', 'QUITADO']
        ])

        const aberto = caixinha.emprestimos.find(e => e.uid === 'aberto')
        expect(aberto).toMatchObject({
            memberEmail: 'jean@example.com',
            totalPaid: 100,
            remainingAmount: 200,
            paidInstallments: 1,
            isOverdue: true
        })
        expect(aberto.billingDates.map(b => b.status)).toEqual(['paid', 'overdue', 'pending'])

        expect(caixinha.emprestimos.find(e => e.uid === 'recusado').refusedReason).toBe('sem saldo')
    })

    it('resume valores contando apenas emprestimos aprovados', async () => {
        mockFind.mockResolvedValue([box])
        const context = { log: jest.fn() }

        await functionUnderTest(context, { query: {} })

        expect(mockFind).toHaveBeenCalledWith('caixinhas', {})
        expect(context.res.body.resumo).toEqual({
            emAberto: 1,
            quitados: 1,
            aguardandoAprovacao: 1,
            atrasados: 1,
            valorEmprestado: 600,
            valorTotal: 600,
            valorRecebido: 400,
            valorAReceber: 200
        })
    })

    it.each([
        ['abertos', ['aberto']],
        ['quitados', ['quitado']]
    ])('filtra por status=%s', async (status, uids) => {
        mockFind.mockResolvedValue([box])
        const context = { log: jest.fn() }

        await functionUnderTest(context, { query: { status } })

        expect(context.res.body.caixinhas[0].emprestimos.map(e => e.uid)).toEqual(uids)
    })

    it('rejeita status desconhecido', async () => {
        const context = { log: jest.fn() }

        await functionUnderTest(context, { query: { status: 'xpto' } })

        expect(context.res.status).toBe(400)
        expect(mockFind).not.toHaveBeenCalled()
    })

    it('rejeita caixinhaId invalido', async () => {
        const context = { log: jest.fn() }

        await functionUnderTest(context, { query: { caixinhaId: 'nao-e-um-id' } })

        expect(context.res.status).toBe(400)
        expect(mockFind).not.toHaveBeenCalled()
    })
})
