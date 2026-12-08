import {type Request, type Response, type NextFunction} from "express";

export const requestTimer = (req: Request, res: Response, next: NextFunction) => {
    const currentTime = performance.now()
    res.on('finish', () => {
        const method = req.method;
        const url = req.originalUrl;
        const status = res.statusCode;
        const timeGlobal = performance.now()

        console.log(`${method} ${url} ${status} ${Number(timeGlobal - currentTime).toFixed(1)}ms`);
    });

    return next()
}