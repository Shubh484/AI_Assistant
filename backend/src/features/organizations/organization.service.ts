import { Organization } from './organization.model';
import { ApiError } from '../../middleware/errorHandler';
import { UpdateOrganizationInput } from './organization.schema';

export async function getOrganization(orgId: string) {
  const org = await Organization.findById(orgId);
  if (!org) {
    throw new ApiError(404, 'Organization not found');
  }
  return org;
}

export async function updateOrganization(orgId: string, input: UpdateOrganizationInput) {
  const org = await Organization.findById(orgId);
  if (!org) {
    throw new ApiError(404, 'Organization not found');
  }

  if (input.name) org.name = input.name;
  if (input.logo) org.logo = input.logo;
  if (input.settings) {
    if (input.settings.aiSystemPrompt !== undefined) {
      org.settings.aiSystemPrompt = input.settings.aiSystemPrompt;
    }
    if (input.settings.maxDocuments !== undefined) {
      org.settings.maxDocuments = input.settings.maxDocuments;
    }
    if (input.settings.chatGreeting !== undefined) {
      org.settings.chatGreeting = input.settings.chatGreeting;
    }
  }

  await org.save();
  return org;
}

export async function getOrganizationMembers(orgId: string) {
  // Import here to avoid circular dependency
  const { User } = await import('../auth/auth.model');
  return User.find({ organizationId: orgId, isActive: true }).select('-password');
}
