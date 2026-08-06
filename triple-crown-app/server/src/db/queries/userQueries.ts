import { getDatabase } from '@/db';
import { User } from '@/types';

export class UserQueries {
  static getUserById(id: string): User | undefined {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
    return row ? this.mapRow(row) : undefined;
  }

  static getUserByEmail(email: string): User | undefined {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
    return row ? this.mapRow(row) : undefined;
  }

  static getAllUsers(): User[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM users ORDER BY name').all() as any[];
    return rows.map(row => this.mapRow(row));
  }

  static countByRole(role: 'player' | 'admin' | 'superadmin'): number {
    const db = getDatabase();
    const row = db.prepare('SELECT COUNT(*) as count FROM users WHERE role = ?').get(role) as { count: number };
    return row.count;
  }

  static createUser(email: string, passwordHash: string, name: string, role: 'player' | 'admin' | 'superadmin' = 'player'): User {
    const db = getDatabase();
    const id = globalThis.crypto.randomUUID();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, email, passwordHash, name, role, now, now);

    return {
      id,
      email,
      passwordHash,
      name,
      role,
      createdAt: new Date(now),
      updatedAt: new Date(now),
    };
  }

  static updateUser(id: string, updates: Partial<User>): User | undefined {
    const db = getDatabase();
    const now = new Date().toISOString();

    const fields: string[] = [];
    const values: any[] = [];

    if (updates.email) {
      fields.push('email = ?');
      values.push(updates.email);
    }
    if (updates.name) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.role) {
      fields.push('role = ?');
      values.push(updates.role);
    }
    if (updates.passwordHash) {
      fields.push('password_hash = ?');
      values.push(updates.passwordHash);
    }

    if (fields.length === 0) return this.getUserById(id);

    fields.push('updated_at = ?');
    values.push(now);
    values.push(id);

    db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);

    return this.getUserById(id);
  }

  private static mapRow(row: any): User {
    return {
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      name: row.name,
      role: row.role,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
