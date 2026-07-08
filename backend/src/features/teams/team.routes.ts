import { Router } from 'express';
import * as teamController from './team.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createTeamSchema, updateTeamSchema, addMemberSchema } from './team.schema';

export const teamRouter = Router();

teamRouter.use(authenticate);

teamRouter.post('/', authorize('owner', 'admin'), validate(createTeamSchema), teamController.createTeam);
teamRouter.get('/', teamController.getTeams);
teamRouter.get('/:teamId', teamController.getTeam);
teamRouter.put('/:teamId', authorize('owner', 'admin'), validate(updateTeamSchema), teamController.updateTeam);
teamRouter.delete('/:teamId', authorize('owner', 'admin'), teamController.deleteTeam);

// Member management
teamRouter.post('/:teamId/members', authorize('owner', 'admin'), validate(addMemberSchema), teamController.addMember);
teamRouter.delete('/:teamId/members/:userId', authorize('owner', 'admin'), teamController.removeMember);
