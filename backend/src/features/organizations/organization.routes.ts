import { Router } from 'express';
import * as orgController from './organization.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { updateOrganizationSchema } from './organization.schema';

export const organizationRouter = Router();

// All routes require authentication
organizationRouter.use(authenticate);

organizationRouter.get('/current', orgController.getOrganization);
organizationRouter.put(
  '/current',
  authorize('owner', 'admin'),
  validate(updateOrganizationSchema),
  orgController.updateOrganization
);
organizationRouter.get('/current/members', orgController.getMembers);
