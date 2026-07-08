import { Request, Response, NextFunction } from 'express';
import * as teamService from './team.service';
import { CreateTeamInput, UpdateTeamInput, AddMemberInput } from './team.schema';

export async function createTeam(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const team = await teamService.createTeam(req.user!.organizationId, req.body as CreateTeamInput);
    res.status(201).json({ success: true, data: { team } });
  } catch (error) {
    next(error);
  }
}

export async function getTeams(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const teams = await teamService.getTeams(req.user!.organizationId);
    res.json({ success: true, data: { teams } });
  } catch (error) {
    next(error);
  }
}

export async function getTeam(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const teamId = req.params.teamId as string;
    const team = await teamService.getTeamById(req.user!.organizationId, teamId);
    res.json({ success: true, data: { team } });
  } catch (error) {
    next(error);
  }
}

export async function updateTeam(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const teamId = req.params.teamId as string;
    const team = await teamService.updateTeam(
      req.user!.organizationId,
      teamId,
      req.body as UpdateTeamInput
    );
    res.json({ success: true, data: { team } });
  } catch (error) {
    next(error);
  }
}

export async function addMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const teamId = req.params.teamId as string;
    const { userId } = req.body as AddMemberInput;
    const team = await teamService.addMember(req.user!.organizationId, teamId, userId);
    res.json({ success: true, data: { team } });
  } catch (error) {
    next(error);
  }
}

export async function removeMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const teamId = req.params.teamId as string;
    const userId = req.params.userId as string;
    const team = await teamService.removeMember(req.user!.organizationId, teamId, userId);
    res.json({ success: true, data: { team } });
  } catch (error) {
    next(error);
  }
}

export async function deleteTeam(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const teamId = req.params.teamId as string;
    await teamService.deleteTeam(req.user!.organizationId, teamId);
    res.json({ success: true, message: 'Team deleted' });
  } catch (error) {
    next(error);
  }
}
