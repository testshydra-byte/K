import { pgTable, serial, numeric, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const systemConfigTable = pgTable("system_config", {
  id: serial("id").primaryKey(),
  monthlyAmount: numeric("monthly_amount", { precision: 10, scale: 2 }).notNull().default("7.50"),
  totalInstallments: integer("total_installments").notNull().default(10),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertConfigSchema = createInsertSchema(systemConfigTable).omit({ id: true });
export type InsertConfig = z.infer<typeof insertConfigSchema>;
export type SystemConfig = typeof systemConfigTable.$inferSelect;
