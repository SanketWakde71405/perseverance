const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/user");

const router = express.Router();

// Use environment variables from .env file
const JWT_SECRET =
  process.env.JWT_SECRET ||
  "5a0146441db8dc5797455eb18efc2e39b3f910d1ccf4d941bdd0dd0444f59d82080bcf2a014aa7eb9c9538f006a399fc6f381c1c82baa5058fd52b81561f69ef";
const GOOGLE_CLIENT_ID =
  process.env.GOOGLE_CLIENT_ID ||
  "997339795579-mfokcqvlf48i9n9029jtgg861iga6rrh.apps.googleusercontent.com";

const client = new OAuth2Client(GOOGLE_CLIENT_ID);

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      businessName: user.business_name,
      planType: user.plan_type,
      onboardingCompleted: user.onboarding_completed === 1,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired token" });
    }
    req.user = user;
    next();
  });
};

// Signup endpoint
router.post("/signup", async (req, res) => {
  try {
    const { email, password, fullName, businessName } = req.body;

    // Validation
    if (!email || !password || !fullName) {
      return res
        .status(400)
        .json({ error: "Email, password, and full name are required" });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    // Password validation (minimum 6 characters)
    if (password.length < 6) {
      return res.status(400).json({
        error: "Password must be at least 6 characters long",
      });
    }

    const userModel = new User(req.db);

    // Check if user already exists
    const existingUser = await userModel.findByEmail(email);

    if (existingUser) {
      return res
        .status(400)
        .json({ error: "User with this email already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await userModel.create({
      email,
      password: hashedPassword,
      fullName,
      businessName,
      authProvider: "local",
      planType: null, // Plan type is null by default
    });

    // Generate token
    const token = generateToken(user);

    res.status(201).json({
      message: "User created successfully",
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        businessName: user.business_name,
        planType: user.plan_type,
        onboardingCompleted: user.onboarding_completed === 1,
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Login endpoint
router.post("/login", async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const userModel = new User(req.db);

    // Find user
    const user = await userModel.findByEmail(email);

    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Check if user signed up with Google
    if (user.auth_provider === "google" && !user.password) {
      return res.status(400).json({
        error: "This account uses Google sign-in. Please sign in with Google.",
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Generate token (with longer expiry if rememberMe is true)
    const tokenExpiry = rememberMe ? "30d" : "7d";
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        businessName: user.business_name,
        planType: user.plan_type,
        onboardingCompleted: user.onboarding_completed === 1,
      },
      JWT_SECRET,
      { expiresIn: tokenExpiry }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        businessName: user.business_name,
        planType: user.plan_type,
        onboardingCompleted: user.onboarding_completed === 1,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Google Sign-In endpoint
router.post("/google", async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ error: "Google credential is required" });
    }

    // Verify Google token
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const googleId = payload["sub"];
    const email = payload["email"];
    const fullName = payload["name"];

    const userModel = new User(req.db);

    // Check if user exists
    let user = await userModel.findByEmailOrGoogleId(email, googleId);

    if (user) {
      // Update google_id if user exists but doesn't have it
      if (!user.google_id) {
        await userModel.updateGoogleId(user.id, googleId, "google");
        user = await userModel.findById(user.id);
      }
    } else {
      // Create new user
      user = await userModel.create({
        email,
        fullName,
        googleId,
        authProvider: "google",
        planType: null, // Plan type is null by default
      });
    }

    // Generate token
    const token = generateToken(user);

    res.json({
      message: "Google sign-in successful",
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        businessName: user.business_name,
        planType: user.plan_type,
        onboardingCompleted: user.onboarding_completed === 1,
      },
    });
  } catch (error) {
    console.error("Google auth error:", error);
    res.status(500).json({ error: "Google authentication failed" });
  }
});

// Complete onboarding (protected route)
router.post("/onboarding", authenticateToken, async (req, res) => {
  try {
    const {
      businessName,
      phoneNumber,
      address,
      industry,
      businessType,
      logoUrl,
    } = req.body;

    // Validation
    if (
      !businessName ||
      !phoneNumber ||
      !address ||
      !industry ||
      !businessType
    ) {
      return res.status(400).json({
        error:
          "Business name, phone number, address, industry, and business type are required",
      });
    }

    // Phone number validation (basic)
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(phoneNumber.replace(/\D/g, ""))) {
      return res.status(400).json({
        error: "Please enter a valid 10-digit phone number",
      });
    }

    const userModel = new User(req.db);
    const updatedUser = await userModel.completeOnboarding(req.user.id, {
      businessName,
      phoneNumber,
      address,
      industry,
      businessType,
      logoUrl,
    });

    // Generate new token with updated data
    const token = generateToken(updatedUser);

    res.json({
      message: "Onboarding completed successfully",
      token,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        fullName: updatedUser.full_name,
        businessName: updatedUser.business_name,
        phoneNumber: updatedUser.phone_number,
        address: updatedUser.address,
        industry: updatedUser.industry,
        businessType: updatedUser.business_type,
        logoUrl: updatedUser.logo_url,
        planType: updatedUser.plan_type,
        onboardingCompleted: updatedUser.onboarding_completed === 1,
      },
    });
  } catch (error) {
    console.error("Onboarding error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get current user (protected route)
router.get("/me", authenticateToken, async (req, res) => {
  try {
    const userModel = new User(req.db);
    const user = await userModel.getUserProfile(req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        businessName: user.businessName,
        phoneNumber: user.phoneNumber,
        address: user.address,
        industry: user.industry,
        businessType: user.businessType,
        logoUrl: user.logoUrl,
        authProvider: user.authProvider,
        planType: user.planType,
        onboardingCompleted: user.onboardingCompleted,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update user profile (protected route)
router.put("/profile", authenticateToken, async (req, res) => {
  try {
    const { fullName, businessName } = req.body;

    // Validation
    if (!fullName) {
      return res.status(400).json({ error: "Full name is required" });
    }

    const userModel = new User(req.db);
    const updatedUser = await userModel.updateProfile(
      req.user.id,
      fullName,
      businessName
    );

    res.json({
      message: "Profile updated successfully",
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        fullName: updatedUser.full_name,
        businessName: updatedUser.business_name,
        planType: updatedUser.plan_type,
        onboardingCompleted: updatedUser.onboarding_completed === 1,
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update plan type (protected route)
router.put("/plan", authenticateToken, async (req, res) => {
  try {
    const { planType } = req.body;

    // Validation
    if (!planType) {
      return res.status(400).json({
        error: "Plan type is required",
      });
    }

    if (planType !== "basic" && planType !== "professional") {
      return res.status(400).json({
        error: "Plan type must be either 'basic' or 'professional'",
      });
    }

    const userModel = new User(req.db);
    const updatedUser = await userModel.updatePlanType(req.user.id, planType);

    // Generate new token with updated plan type
    const token = generateToken(updatedUser);

    res.json({
      message: "Plan type updated successfully",
      token,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        fullName: updatedUser.full_name,
        businessName: updatedUser.business_name,
        planType: updatedUser.plan_type,
        onboardingCompleted: updatedUser.onboarding_completed === 1,
      },
    });
  } catch (error) {
    console.error("Update plan type error:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Change password (protected route)
router.put("/change-password", authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validation
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: "Current password and new password are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        error: "New password must be at least 6 characters long",
      });
    }

    const userModel = new User(req.db);
    const user = await userModel.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if user has a password (not Google-only account)
    if (!user.password) {
      return res.status(400).json({
        error: "Cannot change password for Google sign-in accounts",
      });
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isValidPassword) {
      return res.status(401).json({ error: "Current password is incorrect" });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await req.db.run(
      `UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [hashedPassword, req.user.id]
    );

    res.json({
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Logout endpoint (client-side token removal, but kept for consistency)
router.post("/logout", authenticateToken, (req, res) => {
  // In a JWT system, logout is handled client-side by removing the token
  // This endpoint is here for API consistency and could be extended to:
  // - Add token to a blacklist
  // - Log the logout event
  // - Clear any server-side sessions if implemented

  res.json({
    message: "Logout successful. Please remove the token from client storage.",
  });
});

// Export both router and middleware
module.exports = { router, authenticateToken };
