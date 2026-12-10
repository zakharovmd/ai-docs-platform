import type {NextFunction, Request, Response} from "express";

export const addCacheControlMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    if (req.method === "GET") {
        res.set('Cache-Control', 'no-cache');
    }
    next();
};
