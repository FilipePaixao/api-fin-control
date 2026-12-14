import { localDatabase } from '../../infraestructure/db/local/local-database';

afterEach(() => {
  localDatabase.users.remove({});
  localDatabase.refreshTokens.remove({});
  localDatabase.creditCards.remove({});
  localDatabase.expenses.remove({});
  localDatabase.incomes.remove({});
});
