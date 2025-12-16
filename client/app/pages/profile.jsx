import React, { useState, useEffect, useRef } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Building2,
  Briefcase,
  Edit2,
  Save,
  X,
  ArrowLeft,
  Camera,
  Upload,
  Image as ImageIcon,
} from "lucide-react";
import { useNavigate } from "react-router";
import authService from "../services/authService";

const ProfilePage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showLogoModal, setShowLogoModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  // Initial profile data
  const [profileData, setProfileData] = useState({
    fullName: "",
    email: "",
    businessName: "",
    phoneNumber: "",
    address: "",
    industry: "",
    businessType: "",
    logoUrl: "",
  });

  const [editData, setEditData] = useState({ ...profileData });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    setError("");

    try {
      // Use authService to fetch profile from /auth/me endpoint
      const response = await authService.getProfile();

      // Extract user data from response
      const user = response.user;

      const data = {
        fullName: user.fullName || "",
        email: user.email || "",
        businessName: user.businessName || "",
        phoneNumber: user.phoneNumber || "",
        address: user.address || "",
        industry: user.industry || "",
        businessType: user.businessType || "",
        logoUrl: user.logoUrl || "",
      };

      setProfileData(data);
      setEditData(data);

      // Update localStorage with complete data
      authService.storeAuthData(localStorage.getItem("authToken"), user);
    } catch (err) {
      console.error("Error fetching profile:", err);
      setError(`Failed to load profile: ${err.message}`);

      // Fallback to localStorage if API fails
      const user = authService.getStoredUser();
      if (user) {
        const data = {
          fullName: user.fullName || "",
          email: user.email || "",
          businessName: user.businessName || "",
          phoneNumber: user.phoneNumber || "",
          address: user.address || "",
          industry: user.industry || "",
          businessType: user.businessType || "",
          logoUrl: user.logoUrl || "",
        };
        setProfileData(data);
        setEditData(data);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
    setError("");
    setSuccess("");
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditData({ ...profileData });
    setError("");
    setSuccess("");
  };

  const handleChange = (e) => {
    setEditData({
      ...editData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // Use authService to update profile
      const response = await authService.updateProfile({
        fullName: editData.fullName,
        businessName: editData.businessName,
      });

      // Update localStorage with new data
      if (response.user) {
        const token = localStorage.getItem("authToken");
        authService.storeAuthData(token, response.user);
      }

      // Refresh profile data from server
      await fetchProfile();

      setIsEditing(false);
      setSuccess("Profile updated successfully!");

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleViewLogo = () => {
    setShowLogoModal(true);
    setSelectedFile(null);
    setPreviewUrl("");
  };

  const handleChangeImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        setError("Please select a valid image file");
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError("Image size should be less than 5MB");
        return;
      }

      setSelectedFile(file);

      // Create preview URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result);
      };
      reader.readAsDataURL(file);

      setError("");
    }
  };

  const uploadImageToCloudinary = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "your_upload_preset"); // You'll need to set this up
    formData.append("cloud_name", "your_cloud_name"); // Your Cloudinary cloud name

    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/your_cloud_name/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error("Failed to upload image");
      }

      const data = await response.json();
      return data.secure_url;
    } catch (error) {
      console.error("Cloudinary upload error:", error);
      throw error;
    }
  };

  const handleLogoUpdate = async () => {
    if (!selectedFile) {
      setError("Please select an image to upload");
      return;
    }

    setUploadingLogo(true);
    setError("");

    try {
      // Upload image to Cloudinary (or your preferred service)
      // For now, we'll convert to base64 as a temporary solution
      const logoUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(selectedFile);
      });

      // Update logo through onboarding endpoint
      const response = await authService.completeOnboarding({
        businessName: profileData.businessName,
        phoneNumber: profileData.phoneNumber,
        address: profileData.address,
        industry: profileData.industry,
        businessType: profileData.businessType,
        logoUrl: logoUrl,
      });

      // Update localStorage with new data
      if (response.user) {
        const token = response.token || localStorage.getItem("authToken");
        authService.storeAuthData(token, response.user);
      }

      // Refresh profile data from server
      await fetchProfile();

      setShowLogoModal(false);
      setSelectedFile(null);
      setPreviewUrl("");
      setSuccess("Logo updated successfully!");

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to update logo. Please try again.");
    } finally {
      setUploadingLogo(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Dashboard
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading && !isEditing && !showLogoModal ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading profile...</p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            {/* Profile Header */}
            <div className="px-6 py-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="relative group">
                    <div
                      className="w-20 h-20 bg-transparent rounded-full flex items-center justify-center cursor-pointer"
                      onClick={handleViewLogo}
                    >
                      {profileData.logoUrl ? (
                        <img
                          src={profileData.logoUrl}
                          alt={profileData.fullName}
                          className="w-20 h-20 rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-3xl font-bold text-white">
                          {profileData.fullName?.charAt(0)?.toUpperCase() ||
                            "U"}
                        </span>
                      )}
                    </div>

                    {/* View Logo Button */}
                    <button
                      onClick={handleViewLogo}
                      className="absolute -top-2 -right-2 bg-white rounded-full p-1.5 shadow-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                      title="View/Update logo"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-gray-700" />
                    </button>
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                      {profileData.fullName || "User Profile"}
                    </h1>
                    <p className="text-gray-500 mt-1">{profileData.email}</p>
                  </div>
                </div>
                {!isEditing && (
                  <button
                    onClick={handleEdit}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span>Edit Profile</span>
                  </button>
                )}
              </div>
            </div>

            {/* Messages */}
            {error && (
              <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}
            {success && (
              <div className="mx-6 mt-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                {success}
              </div>
            )}

            {/* Profile Details */}
            <div className="px-6 py-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Full Name */}
                <div>
                  <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                    <User className="w-4 h-4 mr-2" />
                    Full Name
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="fullName"
                      value={editData.fullName}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  ) : (
                    <p className="text-gray-900 px-3 py-2 bg-gray-50 rounded-lg">
                      {profileData.fullName || "Not provided"}
                    </p>
                  )}
                </div>

                {/* Email (Read-only) */}
                <div>
                  <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                    <Mail className="w-4 h-4 mr-2" />
                    Email Address
                  </label>
                  <p className="text-gray-900 px-3 py-2 bg-gray-100 rounded-lg border border-gray-200">
                    {profileData.email}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Email cannot be changed
                  </p>
                </div>

                {/* Business Name */}
                <div>
                  <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                    <Building2 className="w-4 h-4 mr-2" />
                    Business Name
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="businessName"
                      value={editData.businessName}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-gray-900 px-3 py-2 bg-gray-50 rounded-lg">
                      {profileData.businessName || "Not provided"}
                    </p>
                  )}
                </div>

                {/* Phone Number (Read-only - set during onboarding) */}
                <div>
                  <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                    <Phone className="w-4 h-4 mr-2" />
                    Phone Number
                  </label>
                  <p className="text-gray-900 px-3 py-2 bg-gray-50 rounded-lg">
                    {profileData.phoneNumber || "Not provided"}
                  </p>
                  {!isEditing && !profileData.phoneNumber && (
                    <p className="text-xs text-gray-500 mt-1">
                      Complete onboarding to add phone
                    </p>
                  )}
                </div>

                {/* Industry (Read-only - set during onboarding) */}
                <div>
                  <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                    <Briefcase className="w-4 h-4 mr-2" />
                    Industry
                  </label>
                  <p className="text-gray-900 px-3 py-2 bg-gray-50 rounded-lg">
                    {profileData.industry || "Not provided"}
                  </p>
                  {!isEditing && !profileData.industry && (
                    <p className="text-xs text-gray-500 mt-1">
                      Complete onboarding to add industry
                    </p>
                  )}
                </div>

                {/* Business Type (Read-only - set during onboarding) */}
                <div>
                  <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                    <Building2 className="w-4 h-4 mr-2" />
                    Business Type
                  </label>
                  <p className="text-gray-900 px-3 py-2 bg-gray-50 rounded-lg">
                    {profileData.businessType || "Not provided"}
                  </p>
                  {!isEditing && !profileData.businessType && (
                    <p className="text-xs text-gray-500 mt-1">
                      Complete onboarding to add business type
                    </p>
                  )}
                </div>

                {/* Address (Read-only - set during onboarding) */}
                <div className="md:col-span-2">
                  <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                    <MapPin className="w-4 h-4 mr-2" />
                    Address
                  </label>
                  <p className="text-gray-900 px-3 py-2 bg-gray-50 rounded-lg min-h-[80px]">
                    {profileData.address || "Not provided"}
                  </p>
                  {!isEditing && !profileData.address && (
                    <p className="text-xs text-gray-500 mt-1">
                      Complete onboarding to add address
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            {isEditing && (
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end space-x-3">
                <button
                  onClick={handleCancel}
                  disabled={loading}
                  className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                  <span>Cancel</span>
                </button>
                <button
                  onClick={handleSave}
                  disabled={loading}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{loading ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* View/Update Logo Modal */}
      {showLogoModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Business Logo</h3>
              <button
                onClick={() => {
                  setShowLogoModal(false);
                  setSelectedFile(null);
                  setPreviewUrl("");
                  setError("");
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Logo Display */}
            <div className="flex items-center justify-center bg-gray-50 rounded-lg p-8 mb-4 min-h-[300px]">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Logo Preview"
                  className="max-w-full max-h-80 object-contain"
                />
              ) : profileData.logoUrl ? (
                <img
                  src={profileData.logoUrl}
                  alt="Business Logo"
                  className="max-w-full max-h-80 object-contain"
                />
              ) : (
                <div className="text-center">
                  <ImageIcon className="w-16 h-16 text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-500">No logo uploaded yet</p>
                </div>
              )}
            </div>

            {/* Selected File Info */}
            {selectedFile && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-700">
                  <strong>Selected:</strong> {selectedFile.name} (
                  {(selectedFile.size / 1024).toFixed(2)} KB)
                </p>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-between">
              <button
                onClick={handleChangeImageClick}
                disabled={uploadingLogo}
                className="flex items-center space-x-2 px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors disabled:opacity-50"
              >
                <Camera className="w-4 h-4" />
                <span>Change Image</span>
              </button>

              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setShowLogoModal(false);
                    setSelectedFile(null);
                    setPreviewUrl("");
                    setError("");
                  }}
                  disabled={uploadingLogo}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
                >
                  Close
                </button>
                {selectedFile && (
                  <button
                    onClick={handleLogoUpdate}
                    disabled={uploadingLogo}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" />
                    <span>
                      {uploadingLogo ? "Uploading..." : "Upload Logo"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
