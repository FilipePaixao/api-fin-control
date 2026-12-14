import { IIncome } from '../../../domain/income/entity/interfaces/income.interface';
import {
  IIncomeReadFilter,
  IIncomeRepositoryRead,
} from '../../../domain/income/repository/income.repository.read';
import { localDatabase } from '../../db/local/local-database';
import { guardPersistence, newestFirst } from '../persistence-guard';

export class IncomeRepositoryRead implements IIncomeRepositoryRead {
  constructor(private readonly incomes = localDatabase.incomes) {}

  findIncomeById(id: string): Promise<IIncome | null> {
    return guardPersistence('incomes.findById', () =>
      this.incomes.findOne({ id }),
    );
  }

  listIncomes(filter: IIncomeReadFilter): Promise<IIncome[]> {
    return guardPersistence('incomes.list', () =>
      this.incomes
        .find({ ...filter })
        .sort(
          (a, b) =>
            b.referenceMonth.localeCompare(a.referenceMonth) ||
            newestFirst(a.createdAt, b.createdAt),
        ),
    );
  }
}
