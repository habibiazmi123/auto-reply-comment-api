import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";

export const validateBody = <T extends ZodType>(schema: T) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      return res.status(400).json({ error: "Validation failed", errors: error });
    }
  };
};

export const validateQuery = <T extends ZodType>(schema: T) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.query = schema.parse(req.query) as any;
      next();
    } catch (error) {
      return res.status(400).json({ error: "Query validation failed", details: error });
    }
  };
};
