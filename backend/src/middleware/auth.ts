import type { NextFunction, Request, Response } from "express";
import { verifyToken } from "../utils/auth";
import { Role } from "../types";

export interface AuthenticatedRequest extends Request {
  user?: { id: string; name: string; username: string; role: Role };
}

export const authenticate = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  let tokenStr = "";
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    tokenStr = authHeader.replace("Bearer ", "");
  } else if (req.query.token && typeof req.query.token === "string") {
    tokenStr = req.query.token;
  }

  if (!tokenStr) {
    return res.status(401).json({ message: "Missing or invalid authorization token" });
  }

  try {
    req.user = verifyToken(tokenStr);
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const authorize = (...allowedRoles: Role[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: You do not have permission to access this resource as '${req.user.role}'`,
        requiredRoles: allowedRoles,
        userRole: req.user.role,
      });
    }

    next();
  };
};
