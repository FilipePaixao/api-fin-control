import { ExpenseService } from '../../domain/expense/service/expense.service';
import { CreditCardRepositoryRead } from '../../infraestructure/repository/credit-card/credit-card.repository.read';
import { ExpenseRepositoryRead } from '../../infraestructure/repository/expense/expense.repository.read';
import { ExpenseRepositoryWrite } from '../../infraestructure/repository/expense/expense.repository.write';

export class ExpenseServiceFactory {
  static create(): ExpenseService {
    return new ExpenseService({
      expenseRepositoryRead: new ExpenseRepositoryRead(),
      expenseRepositoryWrite: new ExpenseRepositoryWrite(),
      creditCardRepositoryRead: new CreditCardRepositoryRead(),
    });
  }
}
