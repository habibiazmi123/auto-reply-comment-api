import { eq } from "drizzle-orm";
import { db } from "../config/database";
import { users } from "../db/schema";

export class UserRepository {
  async create(data: { email: string; password: string; name?: string }) {
    const [user] = await db.insert(users).values(data).returning();
    return user;
  }

  async findByEmail(email: string) {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async findById(id: string) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async update(id: string, data: Partial<typeof users.$inferInsert>) {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user;
  }
}
