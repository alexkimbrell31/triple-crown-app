import { UserQueries } from '@/db/queries';
import { User } from '@/types';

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
}

export const userService = new UserService();
