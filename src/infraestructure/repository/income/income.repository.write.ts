import { IIncome } from '../../../domain/income/entity/interfaces/income.interface';
import { IIncomeRepositoryWrite } from '../../../domain/income/repository/income.repository.write';
import { localDatabase } from '../../db/local/local-database';
import { guardPersistence } from '../persistence-guard';

export class IncomeRepositoryWrite implements IIncomeRepositoryWrite {
  constructor(private readonly incomes = localDatabase.incomes) {}

  createIncome(income: IIncome): Promise<IIncome> {
    return guardPersistence('incomes.create', () =>
      this.incomes.insert(income),
    );
  }

  createManyIncomes(incomes: IIncome[]): Promise<IIncome[]> {
    return guardPersistence('incomes.createMany', () =>
      this.incomes.insertMany(incomes),
    );
  }

  updateIncomeById(
    id: string,
    payload: Partial<IIncome>,
  ): Promise<IIncome | null> {
    return guardPersistence('incomes.update', () =>
      this.incomes.update(id, payload),
    );
  }

  deleteIncomeById(id: string): Promise<IIncome | null> {
    return guardPersistence(
      'incomes.delete',
      () => this.incomes.remove({ id })[0] ?? null,
    );
  }
}
