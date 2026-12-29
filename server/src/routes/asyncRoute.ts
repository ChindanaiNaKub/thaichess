import type { RequestHandler } from 'express';

type RouteHandler = RequestHandler<Record<string, string>>;

/**
 * Express 4 does not forward rejected promises from async handlers to the
 * error middleware, which leaves the request hanging and the rejection
 * unhandled. Wrap every async route handler so failures reach next(err).
 */
export function asyncRoute(handler: RouteHandler): RouteHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
