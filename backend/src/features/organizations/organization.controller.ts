import { Request, Response, NextFunction } from 'express';
import * as orgService from './organization.service';
import { UpdateOrganizationInput } from './organization.schema';

export async function getOrganization(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const org = await orgService.getOrganization(req.user!.organizationId);
    res.json({ success: true, data: { organization: org } });
  } catch (error) {
    next(error);
  }
}

export async function updateOrganization(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const org = await orgService.updateOrganization(
      req.user!.organizationId,
      req.body as UpdateOrganizationInput
    );
    res.json({ success: true, data: { organization: org } });
  } catch (error) {
    next(error);
  }
}

export async function getMembers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const members = await orgService.getOrganizationMembers(req.user!.organizationId);
    res.json({ success: true, data: { members } });
  } catch (error) {
    next(error);
  }
}
