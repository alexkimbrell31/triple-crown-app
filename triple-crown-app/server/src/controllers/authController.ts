import { Request, Response } from 'express';

export class AuthController {
  static register(req: Request, res: Response): void {
    res.status(501).json({ message: 'register not implemented yet' });
  }

  static login(req: Request, res: Response): void {
    res.status(501).json({ message: 'login not implemented yet' });
  }

  static refresh(req: Request, res: Response): void {
    res.status(501).json({ message: 'refresh not implemented yet' });
  }

  static logout(req: Request, res: Response): void {
    res.status(501).json({ message: 'logout not implemented yet' });
  }

  static me(req: Request, res: Response): void {
    res.status(501).json({ message: 'me not implemented yet' });
  }
}
