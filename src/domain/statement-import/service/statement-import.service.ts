import { IDomainError } from '../../common/errors/domain-error';
import { EErrorCode } from '../../common/errors/enums/EErrorCode';
import { generateId } from '../../common/utils/generate-id';
import { EExpenseCategory } from '../../expense/entity/enums/EExpenseCategory';
import { EExpenseStatus } from '../../expense/entity/enums/EExpenseStatus';
import { EPaymentMethod } from '../../expense/entity/enums/EPaymentMethod';
import { IExpenseService } from '../../expense/interfaces/expense.service.interface';
import { ICreditCardService } from '../../credit-card/interfaces/credit-card.service.interface';
import { EIncomeCategory } from '../../income/entity/enums/EIncomeCategory';
import { EIncomeStatus } from '../../income/entity/enums/EIncomeStatus';
import { IIncomeService } from '../../income/interfaces/income.service.interface';
import {
  EImportDocumentType,
  EImportTransactionKind,
} from '../entity/enums/EImportDocumentType';
import {
  IAnalyzeImportResult,
  IConfirmImportInput,
  IConfirmImportResult,
  IImportedTransaction,
} from '../entity/interfaces/statement-import.interface';
import { IPdfTextExtractor } from '../interfaces/pdf-text-extractor.interface';
import {
  cleanMerchantName,
  datesWithinOneDay,
  extractStructuredInvoiceLines,
  extractStructuredStatementLines,
  guessExpenseCategory,
  guessIncomeCategory,
  isInvoicePaymentDescription,
  looksLikePdf,
  namesLookSimilar,
  parseIsoDate,
  referenceMonthFromIsoDate,
} from '../utils/statement-import.utils';

const MAX_PDF_BYTES = 10 * 1024 * 1024;

type RawExtractedTransaction = {
  kind?: string;
  name?: string;
  amount?: number;
  date?: string;
  category?: string;
  paymentMethod?: string;
  suggestedSkip?: boolean;
};

export interface IParamsStatementImportService {
  pdfTextExtractor: IPdfTextExtractor;
  expenseService: IExpenseService;
  incomeService: IIncomeService;
  creditCardService: ICreditCardService;
}

export class StatementImportService {
  private readonly pdfTextExtractor: IPdfTextExtractor;
  private readonly expenseService: IExpenseService;
  private readonly incomeService: IIncomeService;
  private readonly creditCardService: ICreditCardService;

  constructor({
    pdfTextExtractor,
    expenseService,
    incomeService,
    creditCardService,
  }: IParamsStatementImportService) {
    this.pdfTextExtractor = pdfTextExtractor;
    this.expenseService = expenseService;
    this.incomeService = incomeService;
    this.creditCardService = creditCardService;
  }

  async analyze(
    userId: string,
    input: {
      documentType: EImportDocumentType;
      fileBuffer: Buffer;
      mimeType?: string;
    },
  ): Promise<IAnalyzeImportResult> {
    this.assertValidPdf(input.fileBuffer, input.mimeType);

    let text: string;
    try {
      text = await this.pdfTextExtractor.extract(input.fileBuffer);
    } catch {
      throw {
        status: 400,
        errorCode: EErrorCode.IMPORT_INVALID_PDF,
        message: 'Failed to parse PDF',
      } as IDomainError;
    }

    if (!text.trim()) {
      throw {
        status: 400,
        errorCode: EErrorCode.IMPORT_NO_TEXT,
        message: 'PDF has no extractable text',
      } as IDomainError;
    }

    const [existingExpenses, existingIncomes] = await Promise.all([
      this.expenseService.listExpenses(userId, {}),
      this.incomeService.listIncomes(userId, {}),
    ]);

    const rawTransactions = this.extractTransactions(input.documentType, text);

    if (!rawTransactions.length) {
      throw {
        status: 400,
        errorCode: EErrorCode.IMPORT_NO_TRANSACTIONS,
        message: 'No transactions extracted',
      } as IDomainError;
    }

    const transactions = rawTransactions
      .map((raw) =>
        this.normalizeExtractedTransaction(
          raw,
          input.documentType,
          existingExpenses,
          existingIncomes,
        ),
      )
      .filter((item): item is IImportedTransaction => item !== null);

    if (!transactions.length) {
      throw {
        status: 400,
        errorCode: EErrorCode.IMPORT_NO_TRANSACTIONS,
        message: 'No valid transactions after normalization',
      } as IDomainError;
    }

    return {
      documentType: input.documentType,
      transactions,
      warnings: [],
    };
  }

  async confirm(
    userId: string,
    input: IConfirmImportInput,
  ): Promise<IConfirmImportResult> {
    if (!Object.values(EImportDocumentType).includes(input.documentType)) {
      throw {
        status: 400,
        errorCode: EErrorCode.FIELD_INVALID,
        message: 'Invalid documentType',
      } as IDomainError;
    }

    const selected = (input.transactions ?? []).filter(
      (item) => item.selected !== false,
    );
    if (!selected.length) {
      throw {
        status: 400,
        errorCode: EErrorCode.FIELD_INVALID,
        message: 'No transactions selected',
      } as IDomainError;
    }

    let invoiceCreditCardId: string | undefined;
    if (input.documentType === EImportDocumentType.INVOICE) {
      if (!input.creditCardId?.trim()) {
        throw {
          status: 400,
          errorCode: EErrorCode.FIELD_INVALID,
          message: 'creditCardId is required for INVOICE confirm',
        } as IDomainError;
      }
      await this.creditCardService.getById(userId, input.creditCardId.trim());
      invoiceCreditCardId = input.creditCardId.trim();
    }

    const [existingExpenses, existingIncomes] = await Promise.all([
      this.expenseService.listExpenses(userId, {}),
      this.incomeService.listIncomes(userId, {}),
    ]);

    const expensePayloads = [];
    const incomePayloads = [];
    let skippedDuplicates = 0;

    for (const item of selected) {
      const date = parseIsoDate(item.date);
      if (!date || !item.name?.trim() || !(item.amount > 0)) {
        throw {
          status: 400,
          errorCode: EErrorCode.FIELD_INVALID,
          message: 'Invalid transaction in confirm payload',
        } as IDomainError;
      }

      const name = item.name.trim();
      const isDuplicate =
        item.kind === EImportTransactionKind.EXPENSE
          ? this.isDuplicateExpense(
              name,
              item.amount,
              item.date,
              existingExpenses,
            )
          : item.kind === EImportTransactionKind.INCOME
            ? this.isDuplicateIncome(
                name,
                item.amount,
                item.date,
                existingIncomes,
              )
            : false;

      if (isDuplicate) {
        skippedDuplicates += 1;
        continue;
      }

      const referenceMonth = item.referenceMonth?.match(
        /^\d{4}-(0[1-9]|1[0-2])$/,
      )
        ? item.referenceMonth
        : referenceMonthFromIsoDate(item.date);

      if (item.kind === EImportTransactionKind.EXPENSE) {
        const category = this.parseExpenseCategory(item.category);
        expensePayloads.push({
          userId,
          name,
          description: item.description?.trim() || undefined,
          amount: item.amount,
          category,
          paymentMethod:
            input.documentType === EImportDocumentType.INVOICE
              ? EPaymentMethod.CREDIT_CARD
              : this.parsePaymentMethod(item.paymentMethod),
          status: EExpenseStatus.PAID,
          dueDate: date,
          paidAt: date,
          referenceMonth,
          ...(invoiceCreditCardId ? { creditCardId: invoiceCreditCardId } : {}),
        });
      } else if (item.kind === EImportTransactionKind.INCOME) {
        const category = this.parseIncomeCategory(item.category);
        incomePayloads.push({
          userId,
          name,
          amount: item.amount,
          category,
          referenceMonth,
          receivedAt: date,
          status: EIncomeStatus.RECEIVED,
          source: 'statement-import',
        });
      } else {
        throw {
          status: 400,
          errorCode: EErrorCode.FIELD_INVALID,
          message: 'Invalid transaction kind',
        } as IDomainError;
      }
    }

    if (!expensePayloads.length && !incomePayloads.length) {
      return { expenses: [], incomes: [], skippedDuplicates };
    }

    const expenses = await this.expenseService.createManyExpenses(
      userId,
      expensePayloads,
    );
    let incomes: unknown[] = [];
    try {
      incomes = await this.incomeService.createManyIncomes(
        userId,
        incomePayloads,
      );
    } catch (error) {
      await Promise.all(
        expenses.map((expense) =>
          this.expenseService.deleteExpenseById(
            userId,
            (expense as { id: string }).id,
          ),
        ),
      );
      throw error;
    }

    return { expenses, incomes, skippedDuplicates };
  }

  private assertValidPdf(buffer: Buffer, mimeType?: string): void {
    if (!buffer?.length || buffer.length > MAX_PDF_BYTES) {
      throw {
        status: 400,
        errorCode: EErrorCode.IMPORT_INVALID_PDF,
        message: 'PDF missing or too large',
      } as IDomainError;
    }

    const normalized = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
    const mime = (mimeType ?? '').toLowerCase().trim();
    const mimeOk =
      !mime ||
      mime === 'application/pdf' ||
      mime === 'application/octet-stream' ||
      mime === 'application/x-pdf' ||
      mime.endsWith('/pdf');

    if (!mimeOk || !looksLikePdf(normalized)) {
      throw {
        status: 400,
        errorCode: EErrorCode.IMPORT_INVALID_PDF,
        message: `Not a PDF file (mime=${mime || 'n/a'} header=${normalized.subarray(0, 8).toString('utf8')})`,
      } as IDomainError;
    }
  }

  /** Only known text layouts are read; anything else yields no transactions. */
  private extractTransactions(
    documentType: EImportDocumentType,
    text: string,
  ): RawExtractedTransaction[] {
    if (documentType === EImportDocumentType.INVOICE) {
      return extractStructuredInvoiceLines(text).map((line) => ({
        ...line,
        kind: EImportTransactionKind.EXPENSE,
        category: guessExpenseCategory(line.name),
      }));
    }
    return extractStructuredStatementLines(text).map((line) => ({
      ...line,
      category:
        line.kind === 'EXPENSE'
          ? guessExpenseCategory(line.name)
          : guessIncomeCategory(line.name),
    }));
  }

  private normalizeExtractedTransaction(
    raw: RawExtractedTransaction,
    documentType: EImportDocumentType,
    existingExpenses: Array<{
      name: string;
      amount: number;
      dueDate?: Date;
      paidAt?: Date;
    }>,
    existingIncomes: Array<{ name: string; amount: number; receivedAt?: Date }>,
  ): IImportedTransaction | null {
    const name = raw.name?.trim();
    const amount = Number(raw.amount);
    const date = raw.date?.trim() ?? '';
    if (!name || !(amount > 0) || !parseIsoDate(date)) {
      return null;
    }

    let kind =
      raw.kind === 'INCOME'
        ? EImportTransactionKind.INCOME
        : EImportTransactionKind.EXPENSE;

    if (documentType === EImportDocumentType.INVOICE) {
      kind = EImportTransactionKind.EXPENSE;
    }

    const suggestedSkip =
      Boolean(raw.suggestedSkip) ||
      (documentType === EImportDocumentType.STATEMENT &&
        isInvoicePaymentDescription(name));

    const category =
      kind === EImportTransactionKind.EXPENSE
        ? this.parseExpenseCategory(raw.category)
        : this.parseIncomeCategory(raw.category);

    const paymentMethod =
      kind === EImportTransactionKind.EXPENSE
        ? documentType === EImportDocumentType.INVOICE
          ? EPaymentMethod.CREDIT_CARD
          : this.parsePaymentMethod(raw.paymentMethod)
        : undefined;

    const duplicate =
      kind === EImportTransactionKind.EXPENSE
        ? this.isDuplicateExpense(name, amount, date, existingExpenses)
        : this.isDuplicateIncome(name, amount, date, existingIncomes);

    const selected = !suggestedSkip && !duplicate;

    return {
      tempId: generateId(),
      kind,
      name: cleanMerchantName(name),
      originalName: name,
      description: '',
      amount,
      date,
      referenceMonth: referenceMonthFromIsoDate(date),
      category,
      paymentMethod,
      suggestedSkip,
      duplicate,
      selected,
    };
  }

  private isDuplicateExpense(
    name: string,
    amount: number,
    date: string,
    existingExpenses: Array<{
      name: string;
      amount: number;
      dueDate?: Date;
      paidAt?: Date;
    }>,
  ): boolean {
    return existingExpenses.some(
      (expense) =>
        expense.amount === amount &&
        namesLookSimilar(expense.name, name) &&
        (expense.dueDate || expense.paidAt) &&
        datesWithinOneDay(
          date,
          (expense.dueDate || expense.paidAt)!.toISOString().slice(0, 10),
        ),
    );
  }

  private isDuplicateIncome(
    name: string,
    amount: number,
    date: string,
    existingIncomes: Array<{ name: string; amount: number; receivedAt?: Date }>,
  ): boolean {
    return existingIncomes.some(
      (income) =>
        income.amount === amount &&
        namesLookSimilar(income.name, name) &&
        income.receivedAt &&
        datesWithinOneDay(date, income.receivedAt.toISOString().slice(0, 10)),
    );
  }

  private parseExpenseCategory(value: unknown): EExpenseCategory {
    return Object.values(EExpenseCategory).includes(value as EExpenseCategory)
      ? (value as EExpenseCategory)
      : EExpenseCategory.OTHER;
  }

  private parseIncomeCategory(value: unknown): EIncomeCategory {
    return Object.values(EIncomeCategory).includes(value as EIncomeCategory)
      ? (value as EIncomeCategory)
      : EIncomeCategory.OTHER;
  }

  private parsePaymentMethod(value: unknown): EPaymentMethod | undefined {
    return Object.values(EPaymentMethod).includes(value as EPaymentMethod)
      ? (value as EPaymentMethod)
      : undefined;
  }
}
