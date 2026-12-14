import type { Router } from 'express';

/** Anything that can contribute routes to the HTTP server. */
export interface IController {
  getRoutes(): Router;
}
