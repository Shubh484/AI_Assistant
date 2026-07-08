import { Request, Response, NextFunction } from 'express';
import * as analyticsService from './analytics.service';

export async function getOverview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const stats = await analyticsService.getOverviewStats(req.user!.organizationId);
    res.json({ success: true, data: { stats } });
  } catch (error) {
    next(error);
  }
}
