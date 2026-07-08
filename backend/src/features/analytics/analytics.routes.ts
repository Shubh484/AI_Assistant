import { Router } from 'express';
import * as analyticsController from './analytics.controller';
import { authenticate } from '../../middleware/auth';

export const analyticsRouter = Router();

analyticsRouter.use(authenticate);
analyticsRouter.get('/overview', analyticsController.getOverview);
