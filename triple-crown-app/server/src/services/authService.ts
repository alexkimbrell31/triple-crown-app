import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import type { CookieOptions } from 'express';
import { User, JwtPayload } from '@/types';

const ACCESS_TOKEN_MAX_AGE_MS = 15 * 60 * 1000; // 15 minutes
const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export class AuthService {
  private JWT_SECRET: jwt.Secret = process.env.JWT_SECRET || 'dev-secret-key';
  private REFRESH_TOKEN_SECRET: jwt.Secret = process.env.REFRESH_TOKEN_SECRET || 'dev-refresh-secret';
  private JWT_EXPIRY: jwt.SignOptions['expiresIn'] = '15m';
  private REFRESH_EXPIRY: jwt.SignOptions['expiresIn'] = '7d';

  private baseCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    };
  }

  getAccessCookieOptions(): CookieOptions {
    return { ...this.baseCookieOptions(), maxAge: ACCESS_TOKEN_MAX_AGE_MS };
  }

  getRefreshCookieOptions(): CookieOptions {
    return { ...this.baseCookieOptions(), maxAge: REFRESH_TOKEN_MAX_AGE_MS };
  }

  getClearCookieOptions(): CookieOptions {
    // Must match the attributes used when setting the cookie for the browser to clear it.
    return this.baseCookieOptions();
  }

  async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  generateTokens(user: User): { accessToken: string; refreshToken: string } {
    const payload: JwtPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(payload, this.JWT_SECRET, {
      expiresIn: this.JWT_EXPIRY,
    });

    const refreshToken = jwt.sign({ id: user.id }, this.REFRESH_TOKEN_SECRET, {
      expiresIn: this.REFRESH_EXPIRY,
    });

    return { accessToken, refreshToken };
  }

  verifyAccessToken(token: string): JwtPayload | null {
    try {
      return jwt.verify(token, this.JWT_SECRET) as JwtPayload;
    } catch {
      return null;
    }
  }

  verifyRefreshToken(token: string): { id: string } | null {
    try {
      return jwt.verify(token, this.REFRESH_TOKEN_SECRET) as { id: string };
    } catch {
      return null;
    }
  }
}

export const authService = new AuthService();
