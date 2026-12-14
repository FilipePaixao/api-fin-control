import { IExpense } from '../../../domain/expense/entity/interfaces/expense.interface';
import { IExpenseRepositoryWrite } from '../../../domain/expense/repository/expense.repository.write';
import { localDatabase } from '../../db/local/local-database';
import { guardPersistence } from '../persistence-guard';

export class ExpenseRepositoryWrite implements IExpenseRepositoryWrite {
  constructor(private readonly expenses = localDatabase.expenses) {}

  createExpense(expense: IExpense): Promise<IExpense> {
    return guardPersistence('expenses.create', () =>
      this.expenses.insert(expense),
    );
  }

  createManyExpenses(expenses: IExpense[]): Promise<IExpense[]> {
    return guardPersistence('expenses.createMany', () =>
      this.expenses.insertMany(expenses),
    );
  }

  updateExpenseById(
    id: string,
    payload: Partial<IExpense>,
  ): Promise<IExpense | null> {
    return guardPersistence('expenses.update', () =>
      this.expenses.update(id, payload),
    );
  }

  deleteExpenseById(id: string): Promise<IExpense | null> {
    return guardPersistence(
      'expenses.delete',
      () => this.expenses.remove({ id })[0] ?? null,
    );
  }

  deleteExpensesByIds(ids: string[]): Promise<number> {
    return guardPersistence(
      'expenses.deleteMany',
      () => this.expenses.remove((expense) => ids.includes(expense.id)).length,
    );
  }
}
