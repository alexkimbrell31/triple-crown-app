import { Request, Response } from 'express';

export class ScoreController {
  static listByTournament(req: Request, res: Response): void {
    res.status(501).json({ message: 'list scores by tournament not implemented yet' });
  }

  static listByEvent(req: Request, res: Response): void {
    res.status(501).json({ message: 'list scores by event not implemented yet' });
  }

  static upsert(req: Request, res: Response): void {
    res.status(501).json({ message: 'upsert score not implemented yet' });
  }

  static delete(req: Request, res: Response): void {
    res.status(501).json({ message: 'delete score not implemented yet' });
  }
}
