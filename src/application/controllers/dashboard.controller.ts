import { Request, RequestHandler, Response, Router } from 'express';
import { respondWithError } from '../http/respond-with-error';
import { IController } from '../server/controller.interface';
import { DashboardService } from '../../domain/dashboard/service/dashboard.service';

export class DashboardController implements IController {
  router: Router;
  private readonly dashboardService: DashboardService;
  private readonly authenticateMiddleware: RequestHandler;

  constructor(
    dashboardService: DashboardService,
    authenticateMiddleware: RequestHandler,
  ) {
    this.dashboardService = dashboardService;
    this.authenticateMiddleware = authenticateMiddleware;
    this.router = Router();
    this.initRoutes();
  }

  initRoutes() {
    this.router.get(
      '/dashboard',
      this.authenticateMiddleware,
      this.getDashboard,
    );
  }

  getDashboard = async (req: Request, res: Response): Promise<void> => {
    try {
      const dashboardSummary = await this.dashboardService.getDashboardSummary(
        req.userId!,
        req.query.referenceMonth as string | undefined,
      );
      res.status(200).json(dashboardSummary);
    } catch (error) {
      respondWithError(error, res);
    }
  };

  public getRoutes(): Router {
    return this.router;
  }
}
