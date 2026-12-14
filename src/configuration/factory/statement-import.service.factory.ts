import { StatementImportService } from '../../domain/statement-import/service/statement-import.service';
import { PdfParseTextExtractor } from '../../infraestructure/statement-import/pdf-parse.extractor';
import { CreditCardServiceFactory } from './credit-card.service.factory';
import { ExpenseServiceFactory } from './expense.service.factory';
import { IncomeServiceFactory } from './income.service.factory';

export class StatementImportServiceFactory {
  static create(): StatementImportService {
    return new StatementImportService({
      pdfTextExtractor: new PdfParseTextExtractor(),
      expenseService: ExpenseServiceFactory.create(),
      incomeService: IncomeServiceFactory.create(),
      creditCardService: CreditCardServiceFactory.create(),
    });
  }
}
