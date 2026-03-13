import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User, JwtPayload } from '@/types';

export class AuthService {
  private JWT_SECRET: jwt.Secret = process.env.JWT_SECRET || 'dev-secret-key';
  private REFRESH_TOKEN_SECRET: jwt.Secret = process.env.REFRESH_TOKEN_SECRET || 'dev-refresh-secret';
  private JWT_EXPIRY: jwt.SignOptions['expiresIn'] = '15m';
  private REFRESH_EXPIRY: jwt.SignOptions['expiresIn'] = '7d';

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
