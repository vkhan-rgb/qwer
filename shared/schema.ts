import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role", { enum: ["user", "admin"] }).notNull().default("user"),
  qrCodeQuota: integer("qr_code_quota").notNull().default(10),
  usedQuota: integer("used_quota").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const qrCodes = pgTable("qr_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  destinationUrl: text("destination_url").notNull(),
  shortCode: text("short_code").notNull().unique(),
  category: text("category"),
  logo: text("logo"), // Base64 encoded logo
  
  // Основной паттерн и фон
  dotsColor: text("dots_color").default("#000000"),
  dotsType: text("dots_type", { enum: ["square", "rounded", "classy", "classy-rounded", "extra-rounded", "dots"] }).default("square"),
  backgroundColorSolid: text("background_color_solid").default("#FFFFFF"),
  backgroundGradientType: text("background_gradient_type", { enum: ["linear", "radial"] }),
  backgroundGradientColor1: text("background_gradient_color1"),
  backgroundGradientColor2: text("background_gradient_color2"),
  
  // Внешние узоры глаза (Corner squares)
  cornerSquareColor: text("corner_square_color").default("#000000"),
  cornerSquareType: text("corner_square_type", { enum: ["square", "extra-rounded", "dot"] }).default("square"),
  cornerSquareGradientType: text("corner_square_gradient_type", { enum: ["linear", "radial"] }),
  cornerSquareGradientColor1: text("corner_square_gradient_color1"),
  cornerSquareGradientColor2: text("corner_square_gradient_color2"),
  
  // Внутренние узоры глаза (Corner dots)
  cornerDotColor: text("corner_dot_color").default("#000000"),
  cornerDotType: text("corner_dot_type", { enum: ["square", "dot", "rounded"] }).default("square"),
  cornerDotGradientType: text("corner_dot_gradient_type", { enum: ["linear", "radial"] }),
  cornerDotGradientColor1: text("corner_dot_gradient_color1"),
  cornerDotGradientColor2: text("corner_dot_gradient_color2"),
  
  // Уровень исправления ошибок
  errorCorrectionLevel: text("error_correction_level", { enum: ["L", "M", "Q", "H"] }).default("M"),
  
  // Настройки логотипа
  logoSize: integer("logo_size").default(50), // Размер логотипа в процентах
  logoBackgroundColor: text("logo_background_color").default("#FFFFFF"),
  logoMargin: integer("logo_margin").default(0),
  removeLogoBg: boolean("remove_logo_bg").default(false),
  
  // Дополнительные настройки
  margin: integer("margin").default(0),
  width: integer("width").default(300),
  height: integer("height").default(300),
  
  isActive: boolean("is_active").notNull().default(true),
  scanCount: integer("scan_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const scans = pgTable("scans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  qrCodeId: varchar("qr_code_id").notNull().references(() => qrCodes.id, { onDelete: "cascade" }),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  country: text("country"),
  city: text("city"),
  device: text("device"),
  browser: text("browser"),
  os: text("os"),
  referer: text("referer"),
  scannedAt: timestamp("scanned_at").notNull().defaultNow(),
});

export const activationKeys = pgTable("activation_keys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  keyCode: text("key_code").notNull().unique(),
  qrCodeQuantity: integer("qr_code_quantity").notNull(),
  isUsed: boolean("is_used").notNull().default(false),
  usedBy: varchar("used_by").references(() => users.id),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  usedAt: timestamp("used_at"),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  qrCodes: many(qrCodes),
  usedActivationKeys: many(activationKeys),
}));

export const qrCodesRelations = relations(qrCodes, ({ one, many }) => ({
  user: one(users, {
    fields: [qrCodes.userId],
    references: [users.id],
  }),
  scans: many(scans),
}));

export const scansRelations = relations(scans, ({ one }) => ({
  qrCode: one(qrCodes, {
    fields: [scans.qrCodeId],
    references: [qrCodes.id],
  }),
}));

export const activationKeysRelations = relations(activationKeys, ({ one }) => ({
  usedByUser: one(users, {
    fields: [activationKeys.usedBy],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertQrCodeSchema = createInsertSchema(qrCodes).omit({
  id: true,
  userId: true,
  shortCode: true,
  scanCount: true,
  createdAt: true,
  updatedAt: true,
});

export const insertScanSchema = createInsertSchema(scans).omit({
  id: true,
  scannedAt: true,
});

export const insertActivationKeySchema = createInsertSchema(activationKeys).omit({
  id: true,
  keyCode: true,
  isUsed: true,
  usedBy: true,
  createdAt: true,
  usedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type QrCode = typeof qrCodes.$inferSelect;
export type InsertQrCode = z.infer<typeof insertQrCodeSchema>;
export type Scan = typeof scans.$inferSelect;
export type InsertScan = z.infer<typeof insertScanSchema>;
export type ActivationKey = typeof activationKeys.$inferSelect;
export type InsertActivationKey = z.infer<typeof insertActivationKeySchema>;
