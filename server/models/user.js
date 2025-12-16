const bcrypt = require("bcryptjs");

class User {
  constructor(db) {
    this.db = db;
  }

  // Initialize users table with onboarding fields
  async initialize() {
    await this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT,
        full_name TEXT,
        business_name TEXT,
        phone_number TEXT,
        address TEXT,
        industry TEXT,
        business_type TEXT,
        logo_url TEXT,
        google_id TEXT UNIQUE,
        auth_provider TEXT DEFAULT 'local',
        plan_type TEXT CHECK(plan_type IN ('basic', 'professional')) DEFAULT NULL,
        onboarding_completed BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("✅ Users table initialized");
  }

  // Create new user
  async create({
    email,
    password,
    fullName,
    businessName,
    phoneNumber,
    address,
    industry,
    businessType,
    logoUrl,
    googleId,
    authProvider = "local",
    planType = null,
  }) {
    try {
      // Determine if onboarding is completed based on required fields
      const onboardingCompleted = !!(
        businessName &&
        phoneNumber &&
        address &&
        industry &&
        businessType
      );

      const result = await this.db.run(
        `INSERT INTO users (
          email, password, full_name, business_name, phone_number, 
          address, industry, business_type, logo_url, google_id, 
          auth_provider, plan_type, onboarding_completed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          email,
          password,
          fullName,
          businessName || null,
          phoneNumber || null,
          address || null,
          industry || null,
          businessType || null,
          logoUrl || null,
          googleId || null,
          authProvider,
          planType,
          onboardingCompleted ? 1 : 0,
        ]
      );

      return await this.findById(result.lastID);
    } catch (error) {
      throw error;
    }
  }

  // Find user by email
  async findByEmail(email) {
    return await this.db.get("SELECT * FROM users WHERE email = ?", [email]);
  }

  // Find user by ID
  async findById(id) {
    return await this.db.get("SELECT * FROM users WHERE id = ?", [id]);
  }

  // Find user by Google ID
  async findByGoogleId(googleId) {
    return await this.db.get("SELECT * FROM users WHERE google_id = ?", [
      googleId,
    ]);
  }

  // Find user by email or Google ID
  async findByEmailOrGoogleId(email, googleId) {
    return await this.db.get(
      "SELECT * FROM users WHERE email = ? OR google_id = ?",
      [email, googleId]
    );
  }

  // Update user profile
  async updateProfile(id, fullName, businessName) {
    await this.db.run(
      `UPDATE users SET full_name = ?, business_name = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [fullName, businessName, id]
    );

    return await this.findById(id);
  }

  // Complete onboarding - update all onboarding fields
  async completeOnboarding(
    id,
    { businessName, phoneNumber, address, industry, businessType, logoUrl }
  ) {
    await this.db.run(
      `UPDATE users 
       SET business_name = ?, 
           phone_number = ?, 
           address = ?, 
           industry = ?, 
           business_type = ?, 
           logo_url = ?, 
           onboarding_completed = 1,
           updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [businessName, phoneNumber, address, industry, businessType, logoUrl, id]
    );

    return await this.findById(id);
  }

  // Update plan type
  async updatePlanType(id, planType) {
    // Validate plan type
    if (
      planType !== null &&
      planType !== "basic" &&
      planType !== "professional"
    ) {
      throw new Error(
        'Invalid plan type. Must be "basic", "professional", or null'
      );
    }

    await this.db.run(
      `UPDATE users SET plan_type = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [planType, id]
    );

    return await this.findById(id);
  }

  // Update Google ID
  async updateGoogleId(id, googleId, authProvider) {
    await this.db.run(
      `UPDATE users SET google_id = ?, auth_provider = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [googleId, authProvider, id]
    );

    return await this.findById(id);
  }

  // Get user profile (without sensitive data)
  async getUserProfile(id) {
    const user = await this.findById(id);
    return this.sanitizeUser(user);
  }

  // Check if user needs onboarding
  async needsOnboarding(id) {
    const user = await this.findById(id);
    return user && !user.onboarding_completed;
  }

  // Verify password
  async verifyPassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  // Sanitize user data (remove sensitive information)
  sanitizeUser(user) {
    if (!user) return null;

    const { password, ...sanitized } = user;
    return {
      id: sanitized.id,
      email: sanitized.email,
      fullName: sanitized.full_name,
      businessName: sanitized.business_name,
      phoneNumber: sanitized.phone_number,
      address: sanitized.address,
      industry: sanitized.industry,
      businessType: sanitized.business_type,
      logoUrl: sanitized.logo_url,
      authProvider: sanitized.auth_provider,
      planType: sanitized.plan_type,
      onboardingCompleted: sanitized.onboarding_completed === 1,
      createdAt: sanitized.created_at,
    };
  }
}

module.exports = User;
