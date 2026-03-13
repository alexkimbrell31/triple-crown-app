import { Request, Response } from 'express';

export class TournamentController {
  static list(req: Request, res: Response): void {
    res.status(501).json({ message: 'list tournaments not implemented yet' });
  }

  static getById(req: Request, res: Response): void {
    res.status(501).json({ message: 'get tournament not implemented yet' });
  }

  static create(req: Request, res: Response): void {
    res.status(501).json({ message: 'create tournament not implemented yet' });
  }

  static updateStatus(req: Request, res: Response): void {
    res.status(501).json({ message: 'update tournament status not implemented yet' });
  }
}
