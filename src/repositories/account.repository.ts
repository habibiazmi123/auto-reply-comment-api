import { and, eq } from "drizzle-orm";
import { db } from "../config/database";
import { accounts } from "../db/schema";

export class AccountRepository {
  async create(data: typeof accounts.$inferInsert) {
    const [account] = await db.insert(accounts).values(data).returning();
    return account;
  }

  async findByUserProvider(userId: string, provider: string) {
    return await db
      .select()
      .from(accounts)
      .where(and(eq(accounts.userId, userId), eq(accounts.provider, provider)));
  }

  async findById(id: string) {
    const [account] = await db.select().from(accounts).where(eq(accounts.id, id));
    return account;
  }

  async update(id: string, data: Partial<typeof accounts.$inferInsert>) {
    const [account] = await db.update(accounts).set(data).where(eq(accounts.id, id)).returning();
    return account;
  }

  async findByUserId(userId: string) {
    const [account] = await db.select().from(accounts).where(eq(accounts.userId, userId));
    return account;
  }
}
