import { RequestHandler, Router } from 'express';
import { IUserService } from '../../domain/user/interfaces/user.service.interface';
import { respondWithError } from '../http/respond-with-error';
import {
  EUserGroup,
  requireUserGroup,
} from '../middleware/require-user-group.middleware';
import { IController } from '../server/controller.interface';

export class UserController implements IController {
  private readonly router = Router();

  constructor(
    private readonly userService: IUserService,
    authenticate: RequestHandler,
  ) {
    // "me" routes come first so that "me" is never read as an id.
    this.router
      .put('/users/me/salary', authenticate, this.updateSalary)
      .put('/users/me/profile', authenticate, this.updateProfile)
      .put('/users/me/profile/address', authenticate, this.updateAddress)
      .get('/users/me/onboarding', authenticate, this.getOnboarding)
      .post(
        '/users/me/onboarding/complete',
        authenticate,
        this.completeOnboarding,
      );

    this.router
      .route('/users')
      .get(requireUserGroup(EUserGroup.ADMIN, EUserGroup.BACKOFFICE), this.list)
      .post(this.create);

    this.router
      .route('/users/:id')
      .get(this.getById)
      .put(this.update)
      .delete(this.remove);
  }

  getRoutes(): Router {
    return this.router;
  }

  private get list(): RequestHandler {
    return this.handle(200, () => this.userService.listUsers());
  }

  private get create(): RequestHandler {
    return this.handle(201, ({ body }) =>
      this.userService.createUser({
        id: body.id,
        name: body.name,
        email: body.email,
        createdAt: body.createdAt && new Date(body.createdAt),
      }),
    );
  }

  private get getById(): RequestHandler {
    return this.handle(200, ({ params }) =>
      this.userService.getUserById(params.id),
    );
  }

  private get update(): RequestHandler {
    return this.handle(200, ({ params, body }) =>
      this.userService.updateUserById(params.id, {
        name: body.name,
        email: body.email,
      }),
    );
  }

  private get remove(): RequestHandler {
    return this.handle(200, async ({ params }) => {
      await this.userService.deleteUserById(params.id);
      return { message: 'User deleted successfully' };
    });
  }

  private get updateSalary(): RequestHandler {
    return this.handle(200, ({ userId, body }) =>
      this.userService.updateSalary(userId!, body),
    );
  }

  private get updateProfile(): RequestHandler {
    return this.handle(200, ({ userId, body }) =>
      this.userService.updateProfile(userId!, {
        occupationArea: body.occupationArea,
        investmentProfile: body.investmentProfile,
        livingSituation: body.livingSituation,
      }),
    );
  }

  private get updateAddress(): RequestHandler {
    return this.handle(200, ({ userId, body }) =>
      this.userService.updateProfileAddress(userId!, body),
    );
  }

  private get getOnboarding(): RequestHandler {
    return this.handle(200, ({ userId }) =>
      this.userService.getOnboardingStatus(userId!),
    );
  }

  private get completeOnboarding(): RequestHandler {
    return this.handle(200, ({ userId }) =>
      this.userService.completeOnboarding(userId!),
    );
  }

  private handle(
    status: number,
    action: (req: Parameters<RequestHandler>[0]) => Promise<unknown>,
  ): RequestHandler {
    return async (req, res) => {
      try {
        res.status(status).json(await action(req));
      } catch (error) {
        respondWithError(error, res);
      }
    };
  }
}
