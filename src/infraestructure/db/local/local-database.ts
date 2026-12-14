import path from 'path';
import { LOCAL_DATA_DIR } from '../../../configuration/env-constants/env.constants';
import { IRefreshToken } from '../../../domain/auth/entity/interfaces/refresh-token.interface';
import { ICreditCard } from '../../../domain/credit-card/entity/interfaces/credit-card.interface';
import { IExpense } from '../../../domain/expense/entity/interfaces/expense.interface';
import { IIncome } from '../../../domain/income/entity/interfaces/income.interface';
import { IUser } from '../../../domain/user/entity/interfaces/user.interface';
import { JsonCollection } from './json-collection';
import {
  validateCreditCardRecord,
  validateExpenseRecord,
  validateIncomeRecord,
  validateRefreshTokenRecord,
  validateUserRecord,
} from './record-validators';

const IN_MEMORY = ':memory:';

export class LocalDatabase {
  readonly users: JsonCollection<IUser>;
  readonly refreshTokens: JsonCollection<IRefreshToken>;
  readonly creditCards: JsonCollection<ICreditCard>;
  readonly expenses: JsonCollection<IExpense>;
  readonly incomes: JsonCollection<IIncome>;

  constructor(location: string) {
    const directory =
      location === IN_MEMORY ? undefined : path.resolve(location);

    this.users = new JsonCollection<IUser>({
      name: 'users',
      directory,
      validate: validateUserRecord,
      unique: [
        { name: 'email', read: (user) => user.email },
        { name: 'document', read: (user) => user.document?.value },
      ],
    });
    this.refreshTokens = new JsonCollection<IRefreshToken>({
      name: 'refresh-tokens',
      directory,
      validate: validateRefreshTokenRecord,
      unique: [{ name: 'tokenHash', read: (token) => token.tokenHash }],
    });
    this.creditCards = new JsonCollection<ICreditCard>({
      name: 'credit-cards',
      directory,
      validate: validateCreditCardRecord,
    });
    this.expenses = new JsonCollection<IExpense>({
      name: 'expenses',
      directory,
      validate: validateExpenseRecord,
    });
    this.incomes = new JsonCollection<IIncome>({
      name: 'incomes',
      directory,
      validate: validateIncomeRecord,
    });
  }
}

export const localDatabase = new LocalDatabase(LOCAL_DATA_DIR);
