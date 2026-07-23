import jwt from "jsonwebtoken";
import { Role, User } from "../types";

const secret = process.env.JWT_SECRET || "mini-erp-dev-secret";

export const createToken = (user: User) =>
  jwt.sign(
    {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
    },
    secret,
    {
      expiresIn: "8h",
    }
  );

export const verifyToken = (token: string) =>
  jwt.verify(token, secret) as {
    id: string;
    name: string;
    username: string;
    role: Role;
  };
