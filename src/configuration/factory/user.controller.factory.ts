import { UserController } from '../../application/controllers/user.controller';
import { createAuthenticate } from './authenticate.factory';
import { UserServiceFactory } from './user.service.factory';

export const UserControllerFactory = {
  create: () =>
    new UserController(UserServiceFactory.create(), createAuthenticate()),
};
