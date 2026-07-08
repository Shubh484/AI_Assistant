import jwt from 'jsonwebtoken';
import { User, IUser } from './auth.model';
import { Organization } from '../organizations/organization.model';
import { env } from '../../config/env';
import { ApiError } from '../../middleware/errorHandler';
import { RegisterInput, LoginInput } from './auth.schema';
import { AuthPayload } from '../../middleware/auth';

function generateTokens(payload: AuthPayload): { accessToken: string; refreshToken: string } {
  const accessToken = jwt.sign({ ...payload }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as string & jwt.SignOptions['expiresIn'],
  });

  const refreshToken = jwt.sign({ ...payload }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as string & jwt.SignOptions['expiresIn'],
  });

  return { accessToken, refreshToken };
}

function sanitizeUser(user: IUser) {
  return {
    id: user._id,
    email: user.email,
    name: user.name,
    role: user.role,
    organizationId: user.organizationId,
    teamIds: user.teamIds,
    avatar: user.avatar,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: RegisterInput) {
  const existingUser = await User.findOne({ email: input.email });
  if (existingUser) {
    throw new ApiError(409, 'Email already registered');
  }

  // If organizationName is provided, create the org and make user the owner
  let organizationId: string | undefined;
  let role: 'owner' | 'customer' = 'customer';

  if (input.organizationName) {
    const slug = input.organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const existingOrg = await Organization.findOne({ slug });
    if (existingOrg) {
      throw new ApiError(409, 'Organization name already taken');
    }

    const org = await Organization.create({
      name: input.organizationName,
      slug,
    });

    organizationId = org._id.toString();
    role = 'owner';
  }

  const user = await User.create({
    email: input.email,
    password: input.password,
    name: input.name,
    role,
    organizationId,
  });

  const tokenPayload: AuthPayload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    organizationId: organizationId || '',
  };

  const tokens = generateTokens(tokenPayload);

  return {
    user: sanitizeUser(user),
    ...tokens,
  };
}

export async function loginUser(input: LoginInput) {
  const user = await User.findOne({ email: input.email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account has been deactivated');
  }

  const isPasswordValid = await user.comparePassword(input.password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  // Update last login
  user.lastLoginAt = new Date();
  await user.save();

  const tokenPayload: AuthPayload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    organizationId: user.organizationId?.toString() || '',
  };

  const tokens = generateTokens(tokenPayload);

  return {
    user: sanitizeUser(user),
    ...tokens,
  };
}

export async function refreshAccessToken(refreshToken: string) {
  try {
    const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as AuthPayload;

    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      throw new ApiError(401, 'Invalid refresh token');
    }

    const tokenPayload: AuthPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      organizationId: user.organizationId?.toString() || '',
    };

    const tokens = generateTokens(tokenPayload);

    return {
      user: sanitizeUser(user),
      ...tokens,
    };
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      throw new ApiError(401, 'Invalid or expired refresh token');
    }
    throw error;
  }
}

export async function getCurrentUser(userId: string) {
  const user = await User.findById(userId).populate('organizationId');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return sanitizeUser(user);
}
