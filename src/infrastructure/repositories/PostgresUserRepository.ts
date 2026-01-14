import type { User, NewUser, UserRepository } from "../../domain/User.js";
import { db } from "../db/db.js";
import { users } from "../db/schema.js";
import { eq } from "drizzle-orm";

export class PostgresUserRepository implements UserRepository {
  async create(user: NewUser): Promise<User> {
    const [insertedUser] = await db.insert(users).values({
      name: user.name,
      email: user.email,
      passwordHash: user.passwordHash,
    }).returning();
    
    // Map Drizzle result back to Domain User if needed, but schema matches 1:1 mostly
    return {
      ...insertedUser,
      passwordHash: insertedUser.passwordHash, 
    };
  }

  async findById(id: string): Promise<User | null> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0] || null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0] || null;
  }

  async findAll(): Promise<User[]> {
    return db.select().from(users);
  }

  async update(id: string, userData: Partial<User>): Promise<User | null> {
    const [updatedUser] = await db
      .update(users)
      .set({
        ...userData,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    
    return updatedUser || null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }
}
