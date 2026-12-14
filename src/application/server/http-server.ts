import { Server as NodeServer } from 'http';
import express, { ErrorRequestHandler, Express, RequestHandler } from 'express';
import * as OpenApiValidator from 'express-openapi-validator';
import helmet from 'helmet';
import multer from 'multer';
import { respondWithError } from '../http/respond-with-error';
import { logger } from '../../infraestructure/logging/logger';
import { IController } from './controller.interface';

const BODY_LIMIT = '3mb';
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 30_000;

export interface IHttpServerOptions {
  apiSpecPath: string;
  basePath: string;
  controllers: IController[];
}

export class HttpServer {
  readonly app: Express = express();

  constructor({ apiSpecPath, basePath, controllers }: IHttpServerOptions) {
    this.app.use(helmet());
    this.app.get('/health', (_req, res) => {
      res.json({ status: 'OK' });
    });

    this.app.use(express.json({ limit: BODY_LIMIT }));
    this.app.use(express.urlencoded({ extended: true, limit: BODY_LIMIT }));
    // The library ships its own copy of the Express types, hence the cast.
    const contractMiddlewares = OpenApiValidator.middleware({
      apiSpec: apiSpecPath,
      validateApiSpec: true,
      validateResponses: true,
      fileUploader: {
        storage: multer.memoryStorage(),
        limits: { fileSize: MAX_UPLOAD_BYTES },
      },
    }) as unknown as RequestHandler[];
    this.app.use(contractMiddlewares);

    for (const controller of controllers) {
      this.app.use(basePath, controller.getRoutes());
    }
    this.app.use(HttpServer.handleError);
  }

  start(port: number): NodeServer {
    const server = this.app.listen(port, () => {
      logger.info('http.listening', { url: `http://localhost:${port}` });
    });
    server.setTimeout(REQUEST_TIMEOUT_MS);
    return server;
  }

  /** Contract violations carry their own status; anything else is a 500. */
  private static readonly handleError: ErrorRequestHandler = (
    error,
    _req,
    res,
    next,
  ) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    const status = Number.isInteger(error?.status) ? error.status : 500;
    if (status >= 500) {
      respondWithError(error, res);
      return;
    }
    res.status(status).json({
      message: error.message,
      status,
      errors: Array.isArray(error.errors)
        ? error.errors.map((item: { path?: string; message?: string }) => ({
            field: item.path,
            message: item.message,
          }))
        : [],
    });
  };
}
