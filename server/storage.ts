import { 
  users, qrCodes, scans, activationKeys,
  type User, type InsertUser, 
  type QrCode, type InsertQrCode,
  type Scan, type InsertScan,
  type ActivationKey, type InsertActivationKey
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, gte, lte, inArray } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  
  // QR Code operations
  getQrCode(id: string): Promise<QrCode | undefined>;
  getQrCodeByShortCode(shortCode: string): Promise<QrCode | undefined>;
  getUserQrCodes(userId: string): Promise<QrCode[]>;
  createQrCode(qrCode: InsertQrCode & { userId: string }): Promise<QrCode>;
  updateQrCode(id: string, updates: Partial<QrCode>): Promise<QrCode | undefined>;
  deleteQrCode(id: string): Promise<boolean>;
  
  // Scan operations
  createScan(scan: InsertScan): Promise<Scan>;
  getQrCodeScans(qrCodeId: string): Promise<Scan[]>;
  getUserScanStats(userId: string): Promise<any>;
  getScanAnalytics(qrCodeId: string, startDate?: Date, endDate?: Date): Promise<any>;
  
  // Activation key operations
  getActivationKey(keyCode: string): Promise<ActivationKey | undefined>;
  createActivationKey(key: InsertActivationKey): Promise<ActivationKey>;
  useActivationKey(keyCode: string, userId: string): Promise<boolean>;
  getUnusedActivationKeys(): Promise<ActivationKey[]>;
  
  // Admin operations
  getAllUsers(): Promise<User[]>;
  getSystemStats(): Promise<any>;
  deleteUser(userId: string): Promise<boolean>;
  getUserChartAnalytics(userId: string, startDate: Date, endDate: Date, days: number): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() } as any)
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async getQrCode(id: string): Promise<QrCode | undefined> {
    const [qrCode] = await db.select().from(qrCodes).where(eq(qrCodes.id, id));
    return qrCode || undefined;
  }

  async getQrCodeByShortCode(shortCode: string): Promise<QrCode | undefined> {
    const [qrCode] = await db.select().from(qrCodes).where(eq(qrCodes.shortCode, shortCode));
    return qrCode || undefined;
  }

  async getUserQrCodes(userId: string): Promise<QrCode[]> {
    return await db
      .select()
      .from(qrCodes)
      .where(eq(qrCodes.userId, userId))
      .orderBy(desc(qrCodes.createdAt));
  }

  async createQrCode(qrCodeData: InsertQrCode & { userId: string }): Promise<QrCode> {
    const shortCode = randomUUID().slice(0, 8);
    
    console.log("Creating QR code with data:", qrCodeData);
    
    // Include all styling fields with new schema
    const fullData = {
      userId: qrCodeData.userId,
      name: qrCodeData.name,
      destinationUrl: qrCodeData.destinationUrl,
      shortCode,
      category: qrCodeData.category || null,
      logo: qrCodeData.logo || null,
      
      // Основной паттерн
      dotsColor: qrCodeData.dotsColor || "#000000",
      dotsType: qrCodeData.dotsType || "square",
      
      // Фон
      backgroundColorSolid: qrCodeData.backgroundColorSolid || "#FFFFFF",
      backgroundGradientType: qrCodeData.backgroundGradientType || null,
      backgroundGradientColor1: qrCodeData.backgroundGradientColor1 || null,
      backgroundGradientColor2: qrCodeData.backgroundGradientColor2 || null,
      
      // Внешние узоры глаза
      cornerSquareColor: qrCodeData.cornerSquareColor || "#000000",
      cornerSquareType: qrCodeData.cornerSquareType || "square",
      cornerSquareGradientType: qrCodeData.cornerSquareGradientType || null,
      cornerSquareGradientColor1: qrCodeData.cornerSquareGradientColor1 || null,
      cornerSquareGradientColor2: qrCodeData.cornerSquareGradientColor2 || null,
      
      // Внутренние узоры глаза
      cornerDotColor: qrCodeData.cornerDotColor || "#000000",
      cornerDotType: qrCodeData.cornerDotType || "square",
      cornerDotGradientType: qrCodeData.cornerDotGradientType || null,
      cornerDotGradientColor1: qrCodeData.cornerDotGradientColor1 || null,
      cornerDotGradientColor2: qrCodeData.cornerDotGradientColor2 || null,
      
      // Настройки исправления ошибок и размеры
      errorCorrectionLevel: qrCodeData.errorCorrectionLevel || "M",
      logoSize: qrCodeData.logoSize || 50,
      logoBackgroundColor: qrCodeData.logoBackgroundColor || "#FFFFFF",
      logoMargin: qrCodeData.logoMargin || 0,
      removeLogoBg: qrCodeData.removeLogoBg || false,
      width: qrCodeData.width || 300,
      height: qrCodeData.height || 300,
      margin: qrCodeData.margin || 0,
      
      isActive: true,
      scanCount: 0
    };
    
    console.log("Full QR data:", fullData);
    
    const [qrCode] = await db
      .insert(qrCodes)
      .values(fullData)
      .returning();
    
    // Update user's used quota
    await db
      .update(users)
      .set({ usedQuota: sql`${users.usedQuota} + 1` })
      .where(eq(users.id, qrCodeData.userId));
    
    return qrCode;
  }

  async updateQrCode(id: string, updates: Partial<QrCode>): Promise<QrCode | undefined> {
    const [qrCode] = await db
      .update(qrCodes)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(qrCodes.id, id))
      .returning();
    return qrCode || undefined;
  }

  async deleteQrCode(id: string): Promise<boolean> {
    const result = await db.delete(qrCodes).where(eq(qrCodes.id, id));
    return (result.rowCount || 0) > 0;
  }

  async createScan(scan: InsertScan): Promise<Scan> {
    const [newScan] = await db.insert(scans).values(scan).returning();
    
    // Increment scan count
    await db
      .update(qrCodes)
      .set({ scanCount: sql`${qrCodes.scanCount} + 1` })
      .where(eq(qrCodes.id, scan.qrCodeId));
    
    return newScan;
  }

  async getQrCodeScans(qrCodeId: string): Promise<Scan[]> {
    return await db
      .select()
      .from(scans)
      .where(eq(scans.qrCodeId, qrCodeId))
      .orderBy(desc(scans.scannedAt));
  }

  async getUserScanStats(userId: string): Promise<any> {
    const result = await db
      .select({
        totalScans: sql<number>`sum(${qrCodes.scanCount})`.mapWith(Number),
        totalQrCodes: sql<number>`count(*)`.mapWith(Number),
      })
      .from(qrCodes)
      .where(eq(qrCodes.userId, userId));

    return result[0] || { totalScans: 0, totalQrCodes: 0 };
  }

  async getUserRecentScans(userId: string, startDate: Date, endDate: Date, page: number = 1, limit: number = 50): Promise<any> {
    try {
      // Get user's QR codes
      const userQrCodes = await db
        .select()
        .from(qrCodes)
        .where(eq(qrCodes.userId, userId));

      if (userQrCodes.length === 0) {
        return { scans: [], total: 0, page, limit };
      }

      const qrCodeIds = userQrCodes.map(qr => qr.id);

      // Get total count
      const totalResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(scans)
        .where(
          and(
            inArray(scans.qrCodeId, qrCodeIds),
            gte(scans.scannedAt, startDate),
            lte(scans.scannedAt, endDate)
          )
        );

      const total = totalResult[0]?.count || 0;

      // Get paginated scans with QR code details
      const recentScans = await db
        .select({
          id: scans.id,
          qrCodeId: scans.qrCodeId,
          qrCodeName: qrCodes.name,
          qrCodeUrl: qrCodes.destinationUrl,
          ipAddress: scans.ipAddress,
          userAgent: scans.userAgent,
          country: scans.country,
          city: scans.city,
          device: scans.device,
          browser: scans.browser,
          os: scans.os,
          referer: scans.referer,
          scannedAt: scans.scannedAt,
        })
        .from(scans)
        .innerJoin(qrCodes, eq(scans.qrCodeId, qrCodes.id))
        .where(
          and(
            inArray(scans.qrCodeId, qrCodeIds),
            gte(scans.scannedAt, startDate),
            lte(scans.scannedAt, endDate)
          )
        )
        .orderBy(desc(scans.scannedAt))
        .limit(limit)
        .offset((page - 1) * limit);

      return {
        scans: recentScans,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error) {
      console.error('Error getting user recent scans:', error);
      return { scans: [], total: 0, page, limit, totalPages: 0 };
    }
  }

  async getScanAnalytics(qrCodeId: string, startDate?: Date, endDate?: Date): Promise<any> {
    let whereClause = eq(scans.qrCodeId, qrCodeId);
    
    if (startDate && endDate) {
      whereClause = and(
        eq(scans.qrCodeId, qrCodeId),
        gte(scans.scannedAt, startDate),
        lte(scans.scannedAt, endDate)
      )!;
    }
    
    const scanData = await db.select().from(scans).where(whereClause);
    
    // Group by country for geographic distribution
    const countryStats = scanData.reduce((acc: any, scan) => {
      const country = scan.country || 'Unknown';
      acc[country] = (acc[country] || 0) + 1;
      return acc;
    }, {});

    return {
      totalScans: scanData.length,
      countryDistribution: countryStats,
      deviceBreakdown: scanData.reduce((acc: any, scan) => {
        const device = scan.device || 'Unknown';
        acc[device] = (acc[device] || 0) + 1;
        return acc;
      }, {}),
      scansByDate: scanData.reduce((acc: any, scan) => {
        const date = scan.scannedAt.toISOString().split('T')[0];
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {}),
    };
  }

  async getActivationKey(keyCode: string): Promise<ActivationKey | undefined> {
    const [key] = await db
      .select()
      .from(activationKeys)
      .where(eq(activationKeys.keyCode, keyCode));
    return key || undefined;
  }

  async createActivationKey(keyData: InsertActivationKey): Promise<ActivationKey> {
    const keyCode = `QR-${randomUUID().slice(0, 6).toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`;
    const [key] = await db
      .insert(activationKeys)
      .values({ ...keyData, keyCode })
      .returning();
    return key;
  }

  async useActivationKey(keyCode: string, userId: string): Promise<boolean> {
    const key = await this.getActivationKey(keyCode);
    if (!key || key.isUsed || (key.expiresAt && key.expiresAt < new Date())) {
      return false;
    }

    // Update activation key as used
    await db
      .update(activationKeys)
      .set({ 
        isUsed: true, 
        usedBy: userId, 
        usedAt: new Date() 
      })
      .where(eq(activationKeys.keyCode, keyCode));

    // Update user's quota
    await db
      .update(users)
      .set({ qrCodeQuota: sql`${users.qrCodeQuota} + ${key.qrCodeQuantity}` })
      .where(eq(users.id, userId));

    return true;
  }

  async getUnusedActivationKeys(): Promise<ActivationKey[]> {
    return await db
      .select()
      .from(activationKeys)
      .where(eq(activationKeys.isUsed, false))
      .orderBy(desc(activationKeys.createdAt));
  }

  async deleteUser(userId: string): Promise<boolean> {
    try {
      // Delete user's QR codes and scans first (cascade delete)
      const userQrCodes = await db
        .select()
        .from(qrCodes)
        .where(eq(qrCodes.userId, userId));

      // Delete scans for user's QR codes
      for (const qrCode of userQrCodes) {
        await db
          .delete(scans)
          .where(eq(scans.qrCodeId, qrCode.id));
      }

      // Delete user's QR codes
      await db
        .delete(qrCodes)
        .where(eq(qrCodes.userId, userId));

      // Delete the user
      const result = await db
        .delete(users)
        .where(eq(users.id, userId))
        .returning();

      return result.length > 0;
    } catch (error) {
      console.error("Error deleting user:", error);
      return false;
    }
  }

  async getAllUsers(): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .orderBy(desc(users.createdAt));
  }

  async getSystemStats(): Promise<any> {
    const userCount = await db.select({ count: sql<number>`count(*)`.mapWith(Number) }).from(users);
    const qrCodeCount = await db.select({ count: sql<number>`count(*)`.mapWith(Number) }).from(qrCodes);
    const scanCount = await db.select({ count: sql<number>`count(*)`.mapWith(Number) }).from(scans);
    const activeKeyCount = await db
      .select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(activationKeys)
      .where(eq(activationKeys.isUsed, false));

    return {
      totalUsers: userCount[0]?.count || 0,
      totalQrCodes: qrCodeCount[0]?.count || 0,
      totalScans: scanCount[0]?.count || 0,
      activeKeys: activeKeyCount[0]?.count || 0,
    };
  }

  async getUserChartAnalytics(userId: string, startDate: Date, endDate: Date, days: number): Promise<any> {
    try {
      // Get user's QR codes
      const userQrCodes = await db
        .select()
        .from(qrCodes)
        .where(eq(qrCodes.userId, userId));

      if (userQrCodes.length === 0) {
        return {
          scanTrends: this.generateEmptyDateRange(startDate, endDate),
          countries: [],
          androidDevices: [],
          iosDevices: []
        };
      }

      const qrCodeIds = userQrCodes.map(qr => qr.id);

      // Get all scans for user's QR codes within the date range
      const userScans = await db
        .select()
        .from(scans)
        .where(
          and(
            inArray(scans.qrCodeId, qrCodeIds),
            gte(scans.scannedAt, startDate),
            lte(scans.scannedAt, endDate)
          )
        );

      // Generate scan trends by date
      const scanTrends = this.processScanTrends(userScans, startDate, endDate);
      
      // Generate country distribution
      const countries = this.processCountryData(userScans);
      
      // Generate Android devices breakdown
      const androidDevices = this.processAndroidData(userScans);
      
      // Generate iOS devices breakdown
      const iosDevices = this.processiOSData(userScans);

      return { scanTrends, countries, androidDevices, iosDevices };
    } catch (error) {
      console.error('Error generating user chart analytics:', error);
      return {
        scanTrends: this.generateEmptyDateRange(startDate, endDate),
        countries: [],
        androidDevices: [],
        iosDevices: []
      };
    }
  }

  private generateEmptyDateRange(startDate: Date, endDate: Date) {
    const dates = [];
    const current = new Date(startDate);
    
    while (current <= endDate) {
      dates.push({
        date: current.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        scans: 0
      });
      current.setDate(current.getDate() + 1);
    }
    
    return dates;
  }

  private processScanTrends(scans: any[], startDate: Date, endDate: Date) {
    const scansByDate: { [key: string]: number } = {};
    
    // Group scans by date
    scans.forEach(scan => {
      const date = new Date(scan.scannedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      scansByDate[date] = (scansByDate[date] || 0) + 1;
    });

    // Generate complete date range
    const trends = [];
    const current = new Date(startDate);
    
    while (current <= endDate) {
      const dateStr = current.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      trends.push({
        date: dateStr,
        scans: scansByDate[dateStr] || 0
      });
      current.setDate(current.getDate() + 1);
    }
    
    return trends;
  }

  private processCountryData(scans: any[]) {
    const countryCount: { [key: string]: number } = {};
    let totalScans = scans.length;

    // Count scans by country
    scans.forEach(scan => {
      const country = scan.country || 'Unknown';
      countryCount[country] = (countryCount[country] || 0) + 1;
    });

    // Convert to array and calculate percentages
    return Object.entries(countryCount)
      .map(([country, count]) => ({
        country,
        scans: count,
        percentage: totalScans > 0 ? Math.round((count / totalScans) * 100) : 0
      }))
      .sort((a, b) => b.scans - a.scans)
      .slice(0, 5); // Top 5 countries
  }

  private processDeviceData(scans: any[]) {
    const deviceCount: { [key: string]: number } = {};
    
    // Count scans by device
    scans.forEach(scan => {
      const device = scan.device || 'Unknown';
      deviceCount[device] = (deviceCount[device] || 0) + 1;
    });

    // Convert to array with fill colors
    const colors = [
      "hsl(var(--chart-1))",
      "hsl(var(--chart-2))",
      "hsl(var(--chart-3))",
      "hsl(var(--chart-4))",
      "hsl(var(--chart-5))",
    ];

    return Object.entries(deviceCount)
      .map(([device, scans], index) => ({
        device,
        scans,
        fill: colors[index % colors.length]
      }))
      .sort((a, b) => b.scans - a.scans);
  }

  private processMobileOSData(scans: any[]) {
    const osCount: { [key: string]: number } = {};
    
    // Count scans by operating system, focusing on mobile OS
    scans.forEach(scan => {
      const os = scan.os || 'Other';
      // Group similar OS together
      let category = 'Desktop/Other';
      if (os === 'Android') {
        category = 'Android';
      } else if (os === 'iOS') {
        category = 'iOS';
      } else if (os === 'Windows' || os === 'macOS' || os === 'Linux') {
        category = 'Desktop';
      }
      
      osCount[category] = (osCount[category] || 0) + 1;
    });

    // Convert to array with fill colors and icons
    const colors = {
      'Android': 'hsl(142, 76%, 36%)', // Green
      'iOS': 'hsl(221, 83%, 53%)', // Blue  
      'Desktop': 'hsl(262, 83%, 58%)', // Purple
      'Desktop/Other': 'hsl(220, 14%, 96%)' // Gray
    };

    return Object.entries(osCount)
      .map(([os, scans]) => ({
        os,
        scans,
        fill: colors[os as keyof typeof colors] || 'hsl(220, 14%, 96%)'
      }))
      .sort((a, b) => b.scans - a.scans);
  }

  private processAndroidData(scans: any[]) {
    const androidScans = scans.filter(scan => scan.os === 'Android');
    const deviceCount: { [key: string]: number } = {};
    
    // Count scans by Android device models
    androidScans.forEach(scan => {
      const device = scan.device || 'Unknown Android';
      deviceCount[device] = (deviceCount[device] || 0) + 1;
    });

    // Convert to array with fill colors
    const colors = [
      "hsl(142, 76%, 36%)", // Green shades for Android
      "hsl(120, 60%, 45%)",
      "hsl(100, 55%, 50%)",
      "hsl(80, 50%, 55%)",
      "hsl(60, 45%, 60%)",
    ];

    return Object.entries(deviceCount)
      .map(([device, scans], index) => ({
        device,
        scans,
        fill: colors[index % colors.length]
      }))
      .sort((a, b) => b.scans - a.scans);
  }

  private processiOSData(scans: any[]) {
    const iosScans = scans.filter(scan => scan.os === 'iOS');
    const deviceCount: { [key: string]: number } = {};
    
    // Count scans by iOS device models
    iosScans.forEach(scan => {
      const device = scan.device || 'Unknown iOS';
      deviceCount[device] = (deviceCount[device] || 0) + 1;
    });

    // Convert to array with fill colors
    const colors = [
      "hsl(221, 83%, 53%)", // Blue shades for iOS
      "hsl(200, 75%, 58%)",
      "hsl(180, 70%, 63%)",
      "hsl(160, 65%, 68%)",
      "hsl(140, 60%, 73%)",
    ];

    return Object.entries(deviceCount)
      .map(([device, scans], index) => ({
        device,
        scans,
        fill: colors[index % colors.length]
      }))
      .sort((a, b) => b.scans - a.scans);
  }
}

export const storage = new DatabaseStorage();
