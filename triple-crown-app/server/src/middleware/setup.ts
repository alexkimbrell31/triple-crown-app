import express, { Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

export function setupMiddleware(app: Express): void {
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
      credentials: true,
    })
  );
}
