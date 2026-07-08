import { Team } from './team.model';
import { User } from '../auth/auth.model';
import { ApiError } from '../../middleware/errorHandler';
import { CreateTeamInput, UpdateTeamInput } from './team.schema';

export async function createTeam(orgId: string, input: CreateTeamInput) {
  const existing = await Team.findOne({ organizationId: orgId, name: input.name });
  if (existing) {
    throw new ApiError(409, 'A team with this name already exists in your organization');
  }

  const team = await Team.create({
    name: input.name,
    description: input.description,
    organizationId: orgId,
  });

  return team;
}

export async function getTeams(orgId: string) {
  return Team.find({ organizationId: orgId, isActive: true })
    .populate('memberIds', 'name email avatar')
    .populate('leadId', 'name email avatar')
    .sort({ createdAt: -1 });
}

export async function getTeamById(orgId: string, teamId: string) {
  const team = await Team.findOne({ _id: teamId, organizationId: orgId })
    .populate('memberIds', 'name email avatar role')
    .populate('leadId', 'name email avatar');

  if (!team) {
    throw new ApiError(404, 'Team not found');
  }

  return team;
}

export async function updateTeam(orgId: string, teamId: string, input: UpdateTeamInput) {
  const team = await Team.findOne({ _id: teamId, organizationId: orgId });
  if (!team) {
    throw new ApiError(404, 'Team not found');
  }

  if (input.name) team.name = input.name;
  if (input.description !== undefined) team.description = input.description;

  await team.save();
  return team;
}

export async function addMember(orgId: string, teamId: string, userId: string) {
  const team = await Team.findOne({ _id: teamId, organizationId: orgId });
  if (!team) {
    throw new ApiError(404, 'Team not found');
  }

  const user = await User.findOne({ _id: userId, organizationId: orgId });
  if (!user) {
    throw new ApiError(404, 'User not found in your organization');
  }

  if (team.memberIds.some((id) => id.toString() === userId)) {
    throw new ApiError(409, 'User is already a member of this team');
  }

  team.memberIds.push(user._id);
  await team.save();

  // Also add team to user's teamIds
  if (!user.teamIds.some((id) => id.toString() === teamId)) {
    user.teamIds.push(team._id);
    await user.save();
  }

  return team.populate('memberIds', 'name email avatar');
}

export async function removeMember(orgId: string, teamId: string, userId: string) {
  const team = await Team.findOne({ _id: teamId, organizationId: orgId });
  if (!team) {
    throw new ApiError(404, 'Team not found');
  }

  team.memberIds = team.memberIds.filter((id) => id.toString() !== userId);
  await team.save();

  // Also remove team from user's teamIds
  const user = await User.findById(userId);
  if (user) {
    user.teamIds = user.teamIds.filter((id) => id.toString() !== teamId);
    await user.save();
  }

  return team.populate('memberIds', 'name email avatar');
}

export async function deleteTeam(orgId: string, teamId: string) {
  const team = await Team.findOne({ _id: teamId, organizationId: orgId });
  if (!team) {
    throw new ApiError(404, 'Team not found');
  }

  // Remove team from all members' teamIds
  await User.updateMany(
    { teamIds: team._id },
    { $pull: { teamIds: team._id } }
  );

  team.isActive = false;
  await team.save();
}
