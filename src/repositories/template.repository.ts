import { eq } from "drizzle-orm";
import { db } from "../config/database";
import { templates } from "../db/schema";

export class TemplateRepository {
  async create(data: typeof templates.$inferInsert) {
    const [template] = await db.insert(templates).values(data).returning();
    return template;
  }

  async findByUserId(userId: string) {
    return await db.select().from(templates).where(eq(templates.userId, userId));
  }

  async findById(id: string) {
    const [template] = await db.select().from(templates).where(eq(templates.id, id));
    return template;
  }

  async update(id: string, data: Partial<typeof templates.$inferInsert>) {
    const [template] = await db.update(templates).set(data).where(eq(templates.id, id)).returning();
    return template;
  }

  async delete(id: string) {
    await db.delete(templates).where(eq(templates.id, id));
  }

  async findByContentId(contentId: string) {
    return await db.select().from(templates).where(eq(templates.contentId, contentId));
  }
}
