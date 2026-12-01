import express, { type Router } from 'express';
import jwt from 'jsonwebtoken';

/** A minimal app around one router, the way index.ts mounts it. */
export function buildApp(path: string, router: Router) {
  const app = express();
  app.use(express.json());
  app.use(path, router);
  return app;
}

export function bearer(userId: string) {
  return `Bearer ${jwt.sign({ userId }, process.env.JWT_SECRET!)}`;
}
