import { IExpense } from '../../../domain/expense/entity/interfaces/expense.interface';
import {
  IExpenseReadFilter,
  IExpenseRepositoryRead,
} from '../../../domain/expense/repository/expense.repository.read';
import { localDatabase } from '../../db/local/local-database';
import { guardPersistence, newestFirst } from '../persistence-guard';

export class ExpenseRepositoryRead implements IExpenseRepositoryRead {
  constructor(private readonly expenses = localDatabase.expenses) {}

  findExpenseById(id: string): Promise<IExpense | null> {
    return guardPersistence('expenses.findById', () =>
      this.expenses.findOne({ id }),
    );
  }

  listExpenses({
    from,
    to,
    ...equals
  }: IExpenseReadFilter): Promise<IExpense[]> {
    return guardPersistence('expenses.list', () =>
      this.expenses
        .find(equals)
        .filter(({ dueDate }) => {
          if (!from && !to) return true;
          if (!dueDate) return false;
          return (!from || dueDate >= from) && (!to || dueDate <= to);
        })
        .sort(
          (a, b) =>
            newestFirst(a.dueDate, b.dueDate) ||
            newestFirst(a.createdAt, b.createdAt),
        ),
    );
  }

  listExpensesByInstallmentGroupId(
    userId: string,
    installmentGroupId: string,
  ): Promise<IExpense[]> {
    return this.listExpenses({ userId, installmentGroupId });
  }
}
