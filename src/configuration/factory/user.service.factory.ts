import { UserService } from '../../domain/user/service/user.service';
import { UserRepositoryRead } from '../../infraestructure/repository/user/user.repository.read';
import { UserRepositoryWrite } from '../../infraestructure/repository/user/user.repository.write';

export const UserServiceFactory = {
  create: () =>
    new UserService({
      userRepositoryRead: new UserRepositoryRead(),
      userRepositoryWrite: new UserRepositoryWrite(),
    }),
};
