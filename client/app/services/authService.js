import { authenticatedFetch, handleApiError, API_BASE_URL } from "../utils/api";

class AuthService {
  /**
   * Login user with email and password
   * @param {Object} credentials - Login credentials
   * @returns {Promise<Object>} User data and token
   */
  async login(credentials) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password,
          rememberMe: credentials.rememberMe || false,
        }),
      });
      return handleApiError(response);
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  }

  /**
   * Sign up new user
   * @param {Object} userData - User registration data
   * @returns {Promise<Object>} User data and token
   */
  async signup(userData) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: userData.email,
          password: userData.password,
          fullName: userData.fullName,
          businessName: userData.businessName || "",
        }),
      });
      return handleApiError(response);
    } catch (error) {
      console.error("Signup error:", error);
      throw error;
    }
  }

  /**
   * Login with Google OAuth
   * @param {string} credential - Google OAuth credential
   * @returns {Promise<Object>} User data and token
   */
  async googleLogin(credential) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/google`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ credential }),
      });
      return handleApiError(response);
    } catch (error) {
      console.error("Google login error:", error);
      throw error;
    }
  }

  /**
   * Complete onboarding process
   * @param {Object} onboardingData - Onboarding information
   * @returns {Promise<Object>} Updated user data and token
   */
  async completeOnboarding(onboardingData) {
    try {
      const response = await authenticatedFetch("/auth/onboarding", {
        method: "POST",
        body: JSON.stringify({
          businessName: onboardingData.businessName,
          phoneNumber: onboardingData.phoneNumber,
          address: onboardingData.address,
          industry: onboardingData.industry,
          businessType: onboardingData.businessType,
          logoUrl: onboardingData.logoUrl || "",
        }),
      });
      return handleApiError(response);
    } catch (error) {
      console.error("Onboarding error:", error);
      throw error;
    }
  }

  /**
   * Get current user profile with all details
   * @returns {Promise<Object>} Complete user profile data
   */
  async getProfile() {
    try {
      const response = await authenticatedFetch("/auth/me");
      return handleApiError(response);
    } catch (error) {
      console.error("Error fetching profile:", error);
      throw error;
    }
  }

  /**
   * Update user profile
   * @param {Object} profileData - Updated profile information
   * @returns {Promise<Object>} Updated user data
   */
  async updateProfile(profileData) {
    try {
      const response = await authenticatedFetch("/auth/profile", {
        method: "PUT",
        body: JSON.stringify(profileData),
      });
      return handleApiError(response);
    } catch (error) {
      console.error("Error updating profile:", error);
      throw error;
    }
  }

  /**
   * Update plan type
   * @param {string} planType - Plan type ('basic' or 'professional')
   * @returns {Promise<Object>} Updated user data and new token
   */
  async updatePlanType(planType) {
    try {
      const response = await authenticatedFetch("/auth/plan", {
        method: "PUT",
        body: JSON.stringify({ planType }),
      });
      return handleApiError(response);
    } catch (error) {
      console.error("Error updating plan type:", error);
      throw error;
    }
  }

  /**
   * Change password
   * @param {string} currentPassword - Current password
   * @param {string} newPassword - New password
   * @returns {Promise<Object>} Success message
   */
  async changePassword(currentPassword, newPassword) {
    try {
      const response = await authenticatedFetch("/auth/change-password", {
        method: "PUT",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      return handleApiError(response);
    } catch (error) {
      console.error("Error changing password:", error);
      throw error;
    }
  }

  /**
   * Logout user
   */
  logout() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    localStorage.removeItem("hasSeenDashboard");
  }

  /**
   * Check if user is authenticated
   * @returns {boolean} Authentication status
   */
  isAuthenticated() {
    return !!localStorage.getItem("authToken");
  }

  /**
   * Get stored user data
   * @returns {Object|null} User data or null
   */
  getStoredUser() {
    const userStr = localStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  }

  /**
   * Store authentication data
   * @param {string} token - JWT token
   * @param {Object} user - User data
   */
  storeAuthData(token, user) {
    localStorage.setItem("authToken", token);
    localStorage.setItem("user", JSON.stringify(user));
  }
}

export default new AuthService();
