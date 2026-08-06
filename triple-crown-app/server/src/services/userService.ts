import { UserQueries } from '@/db/queries';
import { authService } from '@/services/authService';
import { User } from '@/types';

export interface UpdateSelfInput {
  name?: string;
  currentPassword?: string;
  newPassword?: string;
}

export class UpdateSelfError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export class UserService {
  getAllUsers(): User[] {
    return UserQueries.getAllUsers();
  }

  getUserById(id: string): User | undefined {
    return UserQueries.getUserById(id);
  }

  updateUser(id: string, updates: Partial<User>): User | undefined {
    return UserQueries.updateUser(id, updates);
  }

  async updateSelf(id: string, input: UpdateSelfInput): Promise<User | undefined> {
    const existing = UserQueries.getUserById(id);
    if (!existing) return undefined;

    const patch: Partial<User> = {};

    if (typeof input.name === 'string') {
      const trimmed = input.name.trim();
      if (trimmed.length === 0) {
        throw new UpdateSelfError('Name cannot be empty');
      }
      patch.name = trimmed;
    }

    const wantsPasswordChange =
      typeof input.newPassword === 'string' && input.newPassword.length > 0;

    if (wantsPasswordChange) {
      const newPassword = input.newPassword as string;
      if (!input.currentPassword) {
        throw new UpdateSelfError('Current password is required to change password');
      }
      const valid = await authService.verifyPassword(input.currentPassword, existing.passwordHash);
      if (!valid) {
        throw new UpdateSelfError('Current password is incorrect');
      }
      if (newPassword.length < 8) {
        throw new UpdateSelfError('New password must be at least 8 characters');
      }
      patch.passwordHash = await authService.hashPassword(newPassword);
    }

    if (Object.keys(patch).length === 0) {
      return existing;
    }

    return UserQueries.updateUser(id, patch);
  }

  async resetUserPassword(id: string, newPassword: string): Promise<User | undefined> {
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      throw new UpdateSelfError('New password must be at least 8 characters');
    }
    const existing = UserQueries.getUserById(id);
    if (!existing) {
      throw new UpdateSelfError('User not found', 404);
    }
    const passwordHash = await authService.hashPassword(newPassword);
    return UserQueries.updateUser(id, { passwordHash });
  }

  updateUserRole(
    id: string,
    role: 'player' | 'admin' | 'superadmin',
    actingUserId: string,
  ): User | undefined {
    if (id === actingUserId) {
      throw new UpdateSelfError('You cannot change your own role', 403);
    }
    const existing = UserQueries.getUserById(id);
    if (!existing) {
      throw new UpdateSelfError('User not found', 404);
    }
    if (existing.role === role) {
      return existing;
    }
    if (existing.role === 'superadmin' && role !== 'superadmin') {
      const superadminCount = UserQueries.countByRole('superadmin');
      if (superadminCount <= 1) {
        throw new UpdateSelfError('Cannot demote the last superadmin', 409);
      }
    }
    return UserQueries.updateUser(id, { role });
  }
}

export const userService = new UserService();
