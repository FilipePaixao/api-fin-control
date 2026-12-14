import path from 'path';
import { AddressControllerFactory } from '../../configuration/factory/address.controller.factory';
import { AuthControllerFactory } from '../../configuration/factory/auth.controller.factory';
import { CreditCardControllerFactory } from '../../configuration/factory/credit-card.controller.factory';
import { DashboardControllerFactory } from '../../configuration/factory/dashboard.controller.factory';
import { ExpenseControllerFactory } from '../../configuration/factory/expense.controller.factory';
import { IncomeControllerFactory } from '../../configuration/factory/income.controller.factory';
import { RegionalEconomicsControllerFactory } from '../../configuration/factory/regional-economics.controller.factory';
import { StatementImportControllerFactory } from '../../configuration/factory/statement-import.controller.factory';
import { UserControllerFactory } from '../../configuration/factory/user.controller.factory';
import { HttpServer } from './http-server';

/** Single composition root, shared by the real process and the tests. */
export function createServer(): HttpServer {
  return new HttpServer({
    apiSpecPath: path.resolve(__dirname, '../../contracts/service.yaml'),
    basePath: '/api',
    controllers: [
      AuthControllerFactory.create(),
      RegionalEconomicsControllerFactory.create(),
      UserControllerFactory.create(),
      AddressControllerFactory.create(),
      CreditCardControllerFactory.create(),
      ExpenseControllerFactory.create(),
      IncomeControllerFactory.create(),
      StatementImportControllerFactory.create(),
      DashboardControllerFactory.create(),
    ],
  });
}
