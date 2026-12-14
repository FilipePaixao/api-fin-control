import { RegionalEconomicsController } from '../../application/controllers/regional-economics.controller';
import { createAuthenticate } from './authenticate.factory';
import { RegionalEconomicsServiceFactory } from './regional-economics.service.factory';
import { UserServiceFactory } from './user.service.factory';

export class RegionalEconomicsControllerFactory {
  static create(): RegionalEconomicsController {
    return new RegionalEconomicsController(
      RegionalEconomicsServiceFactory.create(),
      UserServiceFactory.create(),
      createAuthenticate(),
    );
  }
}
