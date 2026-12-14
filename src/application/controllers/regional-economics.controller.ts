import { Request, RequestHandler, Response, Router } from 'express';
import { notFound } from '../../domain/common/errors/domain-error';
import { IRegionalEconomicsService } from '../../domain/regional-economics/interfaces/regional-economics.service.interface';
import { IUserService } from '../../domain/user/interfaces/user.service.interface';
import { respondWithError } from '../http/respond-with-error';
import { IController } from '../server/controller.interface';

export class RegionalEconomicsController implements IController {
  private readonly router = Router();

  constructor(
    private readonly regionalEconomicsService: IRegionalEconomicsService,
    private readonly userService: IUserService,
    authenticate: RequestHandler,
  ) {
    this.router.get(
      '/users/me/regional-profile',
      authenticate,
      this.getRegionalProfile,
    );
  }

  getRoutes(): Router {
    return this.router;
  }

  private readonly getRegionalProfile = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    try {
      const user = await this.userService.getUserById(req.userId!);
      const profile =
        await this.regionalEconomicsService.getRegionalCostProfile(user);
      if (!profile) {
        throw notFound('Register an address to see regional data');
      }
      res.status(200).json(profile);
    } catch (error) {
      respondWithError(error, res);
    }
  };
}
