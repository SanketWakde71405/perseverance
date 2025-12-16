import { useState } from "react";
import {
  Lock,
  Mail,
  User,
  Building,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import Logo from "../assets/images/logo.svg";
import loginImage from "../assets/images/auth_img.svg";
import { useLocation, useNavigate } from "react-router-dom";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";

// API Configuration
const API_BASE_URL = "http://localhost:3000/api";
const GOOGLE_CLIENT_ID =
  "997339795579-mfokcqvlf48i9n9029jtgg861iga6rrh.apps.googleusercontent.com";

const checkOnboardingStatus = (user) => {
  // Check if user has completed onboarding
  // For new users (especially Google sign-in), businessName might be null
  return (
    user.businessName !== null &&
    user.businessName !== undefined &&
    user.businessName !== ""
  );
};

export default function LoginSignupForm() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const initialMode = params.get("mode") === "signup" ? false : true;

  const [isLogin, setIsLogin] = useState(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    fullName: "",
    businessName: "",
    confirmPassword: "",
    rememberMe: false,
  });

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    // Clear errors when user types
    setError("");
  };

  // Validate form data
  const validateForm = () => {
    if (!formData.email) {
      setError("Email is required");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address");
      return false;
    }

    if (!formData.password) {
      setError("Password is required");
      return false;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long");
      return false;
    }

    if (!isLogin) {
      if (!formData.fullName) {
        setError("Full name is required");
        return false;
      }

      if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match");
        return false;
      }
    }

    return true;
  };

  // Handle Login
  const handleLogin = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          rememberMe: formData.rememberMe,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      // Store token in localStorage
      localStorage.setItem("authToken", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setSuccess("Login successful! Redirecting...");

      // Check if user needs onboarding
      const needsOnboarding = !checkOnboardingStatus(data.user);

      setTimeout(() => {
        if (needsOnboarding) {
          navigate("/onboarding");
        } else {
          // Check if it's first time after onboarding
          const hasSeenDashboard = localStorage.getItem("hasSeenDashboard");
          if (!hasSeenDashboard) {
            navigate("/dashboard?firstTime=true");
            localStorage.setItem("hasSeenDashboard", "true");
          } else {
            navigate("/dashboard");
          }
        }
      }, 1500);
    } catch (err) {
      setError(err.message);
    }
  };

  // Handle Signup
  const handleSignup = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          fullName: formData.fullName,
          businessName: formData.businessName,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Signup failed");
      }

      // Store token in localStorage
      localStorage.setItem("authToken", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setSuccess("Account created successfully! Redirecting...");

      // New users always need onboarding if businessName is empty
      const needsOnboarding =
        !formData.businessName || formData.businessName.trim() === "";

      setTimeout(() => {
        if (needsOnboarding) {
          navigate("/onboarding");
        } else {
          navigate("/dashboard?firstTime=true");
          localStorage.setItem("hasSeenDashboard", "true");
        }
      }, 1500);
    } catch (err) {
      setError(err.message);
    }
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        await handleLogin();
      } else {
        await handleSignup();
      }
    } catch (err) {
      setError(err.message || "An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Handle Google Sign-In Success
  // Handle Google Sign-In Success
  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/auth/google`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          credential: credentialResponse.credential,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Google sign-in failed");
      }

      // Store token in localStorage
      localStorage.setItem("authToken", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setSuccess("Google sign-in successful! Redirecting...");

      // Check if user needs onboarding
      const needsOnboarding = !checkOnboardingStatus(data.user);

      setTimeout(() => {
        if (needsOnboarding) {
          navigate("/onboarding");
        } else {
          // Check if it's first time after onboarding
          const hasSeenDashboard = localStorage.getItem("hasSeenDashboard");
          if (!hasSeenDashboard) {
            navigate("/dashboard?firstTime=true");
            localStorage.setItem("hasSeenDashboard", "true");
          } else {
            navigate("/dashboard");
          }
        }
      }, 1500);
    } catch (err) {
      setError(err.message || "Google sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  // Handle Google Sign-In Error
  const handleGoogleError = () => {
    setError("Google sign-in failed. Please try again.");
  };

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <div className="min-h-screen bg-white flex items-center justify-center my-2 p-4">
        <div className="w-full max-w-6xl flex gap-8 items-center">
          {/* Left Side - Form */}
          <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 border border-gray-100">
            {/* Logo */}
            <div className="flex justify-center mb-6">
              <img src={Logo} alt="Logo" className="h-12 w-auto" />
            </div>

            {/* Toggle Buttons */}
            <div className="flex gap-2 mb-6">
              <button
                onClick={() => {
                  setIsLogin(true);
                  setError("");
                  setSuccess("");
                }}
                disabled={loading}
                className={`flex-1 py-3 rounded-lg font-semibold transition-all ${
                  isLogin
                    ? "bg-teal-600 text-white shadow-md"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                } ${loading ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                Login
              </button>
              <button
                onClick={() => {
                  setIsLogin(false);
                  setError("");
                  setSuccess("");
                }}
                disabled={loading}
                className={`flex-1 py-3 rounded-lg font-semibold transition-all ${
                  !isLogin
                    ? "bg-teal-600 text-white shadow-md"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                } ${loading ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                Signup
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                <AlertCircle
                  className="text-red-500 flex-shrink-0 mt-0.5"
                  size={20}
                />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
                <CheckCircle
                  className="text-green-500 flex-shrink-0 mt-0.5"
                  size={20}
                />
                <p className="text-green-700 text-sm">{success}</p>
              </div>
            )}

            {/* Google Button */}
            <div className="mb-6">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                width="100%"
                size="large"
                text={isLogin ? "signin_with" : "signup_with"}
                shape="rectangular"
                logo_alignment="left"
              />
            </div>

            {/* Divider */}
            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-gray-500">
                  Or continue with email
                </span>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit}>
              <div
                className={`overflow-y-auto px-2 ${!isLogin ? "max-h-80" : ""}`}
              >
                <div>
                  {/* Signup Extra Fields */}
                  {!isLogin && (
                    <>
                      <div className="mb-4">
                        <label className="block text-gray-700 font-medium mb-2">
                          Full Name *
                        </label>
                        <div className="relative">
                          <User
                            className="absolute left-3 top-3.5 text-gray-400"
                            size={20}
                          />
                          <input
                            type="text"
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleInputChange}
                            placeholder="Enter your full name"
                            disabled={loading}
                            className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                            required
                          />
                        </div>
                      </div>

                      <div className="mb-4">
                        <label className="block text-gray-700 font-medium mb-2">
                          Business Name (Optional)
                        </label>
                        <div className="relative">
                          <Building
                            className="absolute left-3 top-3.5 text-gray-400"
                            size={20}
                          />
                          <input
                            type="text"
                            name="businessName"
                            value={formData.businessName}
                            onChange={handleInputChange}
                            placeholder="Enter your business name"
                            disabled={loading}
                            className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Email */}
                  <div className="mb-4">
                    <label className="block text-gray-700 font-medium mb-2">
                      Email *
                    </label>
                    <div className="relative">
                      <Mail
                        className="absolute left-3 top-3.5 text-gray-400"
                        size={20}
                      />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="Enter your email"
                        disabled={loading}
                        className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                        required
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="mb-4">
                    <label className="block text-gray-700 font-medium mb-2">
                      Password *
                    </label>
                    <div className="relative">
                      <Lock
                        className="absolute left-3 top-3.5 text-gray-400"
                        size={20}
                      />
                      <input
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        placeholder="Enter your password"
                        disabled={loading}
                        className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                        required
                      />
                    </div>
                    {!isLogin && (
                      <p className="text-xs text-gray-500 mt-1">
                        Minimum 6 characters
                      </p>
                    )}
                  </div>

                  {/* Confirm Password - Signup only */}
                  {!isLogin && (
                    <div className="mb-4">
                      <label className="block text-gray-700 font-medium mb-2">
                        Confirm Password *
                      </label>
                      <div className="relative">
                        <Lock
                          className="absolute left-3 top-3.5 text-gray-400"
                          size={20}
                        />
                        <input
                          type="password"
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleInputChange}
                          placeholder="Confirm your password"
                          disabled={loading}
                          className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                          required
                        />
                      </div>
                    </div>
                  )}

                  {/* Remember Me & Forgot Password - Login only */}
                  {isLogin && (
                    <div className="flex items-center justify-between mb-6">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          name="rememberMe"
                          checked={formData.rememberMe}
                          onChange={handleInputChange}
                          disabled={loading}
                          className="w-4 h-4 text-teal-600 border-gray-300 rounded focus:ring-teal-500 disabled:cursor-not-allowed"
                        />
                        <span className="text-gray-700">Remember me</span>
                      </label>
                      <a
                        href="#"
                        className="text-gray-700 hover:text-teal-600 transition-colors"
                      >
                        Forgot Password?
                      </a>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-teal-600 text-white py-3.5 rounded-lg font-semibold hover:bg-teal-700 transition-colors shadow-md mb-4 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <svg
                          className="animate-spin h-5 w-5 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        <span>Processing...</span>
                      </>
                    ) : (
                      <span>{isLogin ? "Login" : "Sign Up"}</span>
                    )}
                  </button>
                </div>
              </div>
            </form>

            {/* Toggle Text */}
            <div className="text-center mt-4">
              <span className="text-gray-700">
                {isLogin
                  ? "Don't have an account? "
                  : "Already have an account? "}
                <button
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setError("");
                    setSuccess("");
                  }}
                  disabled={loading}
                  className="text-teal-600 font-semibold hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLogin ? "Signup" : "Login"}
                </button>
              </span>
            </div>
          </div>

          {/* Right Side - Illustration */}
          <div className="hidden lg:block flex-1">
            <img
              src={loginImage}
              alt="Login illustration"
              className="w-full max-w-xl mx-auto drop-shadow-2xl"
            />
          </div>
        </div>
      </div>
    </GoogleOAuthProvider>
  );
}
