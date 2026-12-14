import { StatementImportService } from '../../../../domain/statement-import/service/statement-import.service';
import {
  EImportDocumentType,
  EImportTransactionKind,
} from '../../../../domain/statement-import/entity/enums/EImportDocumentType';
import { EErrorCode } from '../../../../domain/common/errors/enums/EErrorCode';
import { EExpenseCategory } from '../../../../domain/expense/entity/enums/EExpenseCategory';
import { EExpenseStatus } from '../../../../domain/expense/entity/enums/EExpenseStatus';
import { EPaymentMethod } from '../../../../domain/expense/entity/enums/EPaymentMethod';
import { EIncomeCategory } from '../../../../domain/income/entity/enums/EIncomeCategory';
import { IExpenseService } from '../../../../domain/expense/interfaces/expense.service.interface';
import { IIncomeService } from '../../../../domain/income/interfaces/income.service.interface';
import { ICreditCardService } from '../../../../domain/credit-card/interfaces/credit-card.service.interface';
import { IPdfTextExtractor } from '../../../../domain/statement-import/interfaces/pdf-text-extractor.interface';

function createPdfExtractor(text: string): IPdfTextExtractor {
  return {
    extract: jest.fn().mockResolvedValue(text),
  };
}

function createExpenseService(
  override: Partial<IExpenseService> = {},
): IExpenseService {
  return {
    createExpense: jest.fn(),
    createManyExpenses: jest.fn().mockResolvedValue([]),
    listExpenses: jest.fn().mockResolvedValue([]),
    getExpenseById: jest.fn(),
    updateExpenseById: jest.fn(),
    deleteExpenseById: jest.fn(),
    payExpenseById: jest.fn(),
    createInstallmentExpenses: jest.fn(),
    deleteInstallmentGroup: jest.fn(),
    ...override,
  };
}

function createIncomeService(
  override: Partial<IIncomeService> = {},
): IIncomeService {
  return {
    createIncome: jest.fn(),
    createManyIncomes: jest.fn().mockResolvedValue([]),
    listIncomes: jest.fn().mockResolvedValue([]),
    getIncomeById: jest.fn(),
    updateIncomeById: jest.fn(),
    deleteIncomeById: jest.fn(),
    receiveIncomeById: jest.fn(),
    ...override,
  };
}

function createCreditCardService(
  override: Partial<ICreditCardService> = {},
): ICreditCardService {
  return {
    create: jest.fn(),
    list: jest.fn().mockResolvedValue([]),
    getById: jest.fn().mockResolvedValue({
      id: 'card-1',
      userId: 'user-1',
      name: 'Cartão Exemplo',
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    update: jest.fn(),
    delete: jest.fn(),
    ...override,
  };
}

function buildService(params: {
  text?: string;
  expenseService?: IExpenseService;
  incomeService?: IIncomeService;
  creditCardService?: ICreditCardService;
}) {
  return new StatementImportService({
    pdfTextExtractor: createPdfExtractor(params.text ?? ''),
    expenseService: params.expenseService ?? createExpenseService(),
    incomeService: params.incomeService ?? createIncomeService(),
    creditCardService: params.creditCardService ?? createCreditCardService(),
  });
}

const pdfHeader = Buffer.from('%PDF-1.4 fake content for tests');

describe('StatementImportService.analyze', () => {
  const analyze = (
    service: StatementImportService,
    documentType: EImportDocumentType,
    fileBuffer = pdfHeader,
    mimeType = 'application/pdf',
  ) => service.analyze('user-1', { documentType, fileBuffer, mimeType });

  it('Should read a card bill without saving anything', async () => {
    const expenseService = createExpenseService();
    const service = buildService({
      expenseService,
      text: `FATURA 28 JAN 2026
21 DEZ •••• 0001 MP *Livraria Exemplo - Parcela 3/3 R$ 1.238,66
22 JAN •••• 0002 Mercado Exemplo R$ 19,58
22 JAN •••• 0002 Mercado Exemplo R$ 19,58
21 JAN Pagamento em 21 JAN −R$ 823,59
`,
    });

    const { transactions } = await analyze(
      service,
      EImportDocumentType.INVOICE,
    );

    expect(transactions).toHaveLength(3);
    expect(transactions[0]).toMatchObject({
      kind: EImportTransactionKind.EXPENSE,
      name: 'Livraria Exemplo',
      originalName: 'MP *Livraria Exemplo - Parcela 3/3',
      amount: 1238.66,
      date: '2025-12-21',
      referenceMonth: '2025-12',
      category: EExpenseCategory.EDUCATION,
      paymentMethod: EPaymentMethod.CREDIT_CARD,
      selected: true,
    });
    expect(transactions[1].category).toBe(EExpenseCategory.FOOD);
    expect(transactions[2]).toMatchObject({
      suggestedSkip: true,
      selected: false,
    });
    expect(expenseService.createManyExpenses).not.toHaveBeenCalled();
  });

  it('Should tell incomes from expenses in a bank statement', async () => {
    const service = buildService({
      text: `Extrato da conta
01/09/2026 SALDO ANTERIOR 900,00
05/09/2026 Salário Empresa Exemplo 5.000,00
06/09/2026 Posto Exemplo -150,25
07/09/2026 Farmácia Exemplo R$ 32,50 D
08/09/2026 Pagamento fatura cartao - R$ 1.200,00
31/02/2026 Data Impossível -10,00
`,
    });

    const { transactions } = await analyze(
      service,
      EImportDocumentType.STATEMENT,
    );

    expect(
      transactions.map(({ kind, amount, category, selected }) => ({
        kind,
        amount,
        category,
        selected,
      })),
    ).toEqual([
      { kind: 'INCOME', amount: 5000, category: 'SALARY', selected: true },
      {
        kind: 'EXPENSE',
        amount: 150.25,
        category: 'TRANSPORT',
        selected: true,
      },
      { kind: 'EXPENSE', amount: 32.5, category: 'HEALTH', selected: true },
      { kind: 'EXPENSE', amount: 1200, category: 'OTHER', selected: false },
    ]);
  });

  it('Should mark what was already registered as duplicate', async () => {
    const service = buildService({
      text: '10/09/2026 Táxi Exemplo -32,50',
      expenseService: createExpenseService({
        listExpenses: jest.fn().mockResolvedValue([
          {
            name: 'Taxi Exemplo',
            amount: 32.5,
            dueDate: new Date('2026-09-11T12:00:00.000Z'),
          },
        ]),
      }),
    });

    const { transactions } = await analyze(
      service,
      EImportDocumentType.STATEMENT,
    );

    expect(transactions[0]).toMatchObject({ duplicate: true, selected: false });
  });

  it.each([
    ['blank text', '   ', EErrorCode.IMPORT_NO_TEXT],
    ['an unknown layout', 'texto livre', EErrorCode.IMPORT_NO_TRANSACTIONS],
  ])('Should reject %s', async (_case, text, errorCode) => {
    await expect(
      analyze(buildService({ text }), EImportDocumentType.STATEMENT),
    ).rejects.toMatchObject({ status: 400, errorCode });
  });

  it('Should reject files that are not a PDF', async () => {
    const service = buildService({ text: 'x' });
    const invalid = { errorCode: EErrorCode.IMPORT_INVALID_PDF };

    await expect(
      analyze(service, EImportDocumentType.INVOICE, Buffer.from('plain')),
    ).rejects.toMatchObject(invalid);
    await expect(
      analyze(service, EImportDocumentType.INVOICE, pdfHeader, 'image/png'),
    ).rejects.toMatchObject(invalid);
  });
});

describe('StatementImportService.confirm', () => {
  it('forces CREDIT_CARD on confirm for invoice even if payload says otherwise', async () => {
    const expenseService = createExpenseService({
      createManyExpenses: jest
        .fn()
        .mockImplementation(
          async (_userId: string, payloads: Array<Record<string, unknown>>) =>
            payloads.map((payload, index: number) => ({
              id: `exp-${index}`,
              ...payload,
              createdAt: new Date(),
              updatedAt: new Date(),
            })),
        ),
    });
    const service = buildService({ expenseService });

    await service.confirm('user-1', {
      documentType: EImportDocumentType.INVOICE,
      creditCardId: 'card-1',
      transactions: [
        {
          kind: EImportTransactionKind.EXPENSE,
          name: 'Streaming Exemplo',
          amount: 39.9,
          date: '2026-09-01',
          referenceMonth: '2026-09',
          category: EExpenseCategory.SUBSCRIPTIONS,
          paymentMethod: EPaymentMethod.PIX,
          selected: true,
        },
      ],
    });

    expect(expenseService.createManyExpenses).toHaveBeenCalledWith(
      'user-1',
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Streaming Exemplo',
          paymentMethod: EPaymentMethod.CREDIT_CARD,
          creditCardId: 'card-1',
        }),
      ]),
    );
  });

  it('persists description on confirm expense payload', async () => {
    const expenseService = createExpenseService({
      createManyExpenses: jest.fn().mockResolvedValue([]),
    });
    const service = buildService({ expenseService });

    await service.confirm('user-1', {
      documentType: EImportDocumentType.INVOICE,
      creditCardId: 'card-1',
      transactions: [
        {
          kind: EImportTransactionKind.EXPENSE,
          name: 'Salão Exemplo',
          description: 'Corte de cabelo',
          amount: 175,
          date: '2026-08-28',
          referenceMonth: '2026-09',
          category: EExpenseCategory.OTHER,
          selected: true,
        },
      ],
    });

    expect(expenseService.createManyExpenses).toHaveBeenCalledWith(
      'user-1',
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Salão Exemplo',
          description: 'Corte de cabelo',
        }),
      ]),
    );
  });

  it('rejects INVOICE confirm without creditCardId', async () => {
    const expenseService = createExpenseService();
    const service = buildService({ expenseService });

    await expect(
      service.confirm('user-1', {
        documentType: EImportDocumentType.INVOICE,
        transactions: [
          {
            kind: EImportTransactionKind.EXPENSE,
            name: 'Streaming Exemplo',
            amount: 39.9,
            date: '2026-09-01',
            referenceMonth: '2026-09',
            category: EExpenseCategory.SUBSCRIPTIONS,
            selected: true,
          },
        ],
      }),
    ).rejects.toMatchObject({ errorCode: EErrorCode.FIELD_INVALID });

    expect(expenseService.createManyExpenses).not.toHaveBeenCalled();
  });

  it('skips duplicate expenses on confirm and reports skippedDuplicates', async () => {
    const expenseService = createExpenseService({
      listExpenses: jest.fn().mockResolvedValue([
        {
          id: 'e1',
          userId: 'user-1',
          name: 'Streaming Exemplo',
          amount: 39.9,
          category: EExpenseCategory.SUBSCRIPTIONS,
          status: EExpenseStatus.PAID,
          referenceMonth: '2026-09',
          dueDate: new Date('2026-09-01T12:00:00.000Z'),
          paidAt: new Date('2026-09-01T12:00:00.000Z'),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]),
      createManyExpenses: jest.fn().mockResolvedValue([]),
    });
    const service = buildService({ expenseService });

    const result = await service.confirm('user-1', {
      documentType: EImportDocumentType.INVOICE,
      creditCardId: 'card-1',
      transactions: [
        {
          kind: EImportTransactionKind.EXPENSE,
          name: 'Streaming Exemplo',
          amount: 39.9,
          date: '2026-09-01',
          referenceMonth: '2026-09',
          category: EExpenseCategory.SUBSCRIPTIONS,
          selected: true,
        },
      ],
    });

    expect(result.skippedDuplicates).toBe(1);
    expect(result.expenses).toEqual([]);
    expect(expenseService.createManyExpenses).not.toHaveBeenCalled();
  });

  it('rolls back expenses when income create fails', async () => {
    const createdExpenses = [
      {
        id: 'exp-1',
        userId: 'user-1',
        name: 'Táxi Exemplo',
        amount: 20,
      },
    ];
    const expenseService = createExpenseService({
      createManyExpenses: jest.fn().mockResolvedValue(createdExpenses),
      deleteExpenseById: jest.fn().mockResolvedValue(undefined),
    });
    const incomeService = createIncomeService({
      createManyIncomes: jest
        .fn()
        .mockRejectedValue(new Error('income failed')),
    });
    const service = buildService({ expenseService, incomeService });

    await expect(
      service.confirm('user-1', {
        documentType: EImportDocumentType.STATEMENT,
        transactions: [
          {
            kind: EImportTransactionKind.EXPENSE,
            name: 'Táxi Exemplo',
            amount: 20,
            date: '2026-09-01',
            referenceMonth: '2026-09',
            category: EExpenseCategory.TRANSPORT,
            selected: true,
          },
          {
            kind: EImportTransactionKind.INCOME,
            name: 'Salario',
            amount: 5000,
            date: '2026-09-05',
            referenceMonth: '2026-09',
            category: EIncomeCategory.SALARY,
            selected: true,
          },
        ],
      }),
    ).rejects.toThrow('income failed');

    expect(expenseService.deleteExpenseById).toHaveBeenCalledWith(
      'user-1',
      'exp-1',
    );
  });

  it('creates only selected transactions', async () => {
    const expenseService = createExpenseService({
      createManyExpenses: jest
        .fn()
        .mockImplementation(
          async (_userId: string, payloads: Array<Record<string, unknown>>) =>
            payloads.map((payload, index: number) => ({
              id: `exp-${index}`,
              ...payload,
              status: EExpenseStatus.PAID,
              createdAt: new Date(),
              updatedAt: new Date(),
            })),
        ),
    });
    const incomeService = createIncomeService({
      createManyIncomes: jest
        .fn()
        .mockImplementation(
          async (_userId: string, payloads: Array<Record<string, unknown>>) =>
            payloads.map((payload, index: number) => ({
              id: `inc-${index}`,
              ...payload,
              createdAt: new Date(),
              updatedAt: new Date(),
            })),
        ),
    });
    const service = buildService({ expenseService, incomeService });

    const result = await service.confirm('user-1', {
      documentType: EImportDocumentType.STATEMENT,
      transactions: [
        {
          kind: EImportTransactionKind.EXPENSE,
          name: 'Padaria',
          amount: 20,
          date: '2026-09-01',
          referenceMonth: '2026-09',
          category: EExpenseCategory.FOOD,
          selected: true,
        },
        {
          kind: EImportTransactionKind.INCOME,
          name: 'Salario',
          amount: 5000,
          date: '2026-09-05',
          referenceMonth: '2026-09',
          category: EIncomeCategory.SALARY,
          selected: true,
        },
        {
          kind: EImportTransactionKind.EXPENSE,
          name: 'Skip me',
          amount: 10,
          date: '2026-09-02',
          referenceMonth: '2026-09',
          category: EExpenseCategory.OTHER,
          selected: false,
        },
      ],
    });

    expect(expenseService.createManyExpenses).toHaveBeenCalledWith(
      'user-1',
      expect.arrayContaining([
        expect.objectContaining({ name: 'Padaria', amount: 20 }),
      ]),
    );
    expect(incomeService.createManyIncomes).toHaveBeenCalledWith(
      'user-1',
      expect.arrayContaining([
        expect.objectContaining({ name: 'Salario', amount: 5000 }),
      ]),
    );
    expect(result.expenses).toHaveLength(1);
    expect(result.incomes).toHaveLength(1);
  });
});
