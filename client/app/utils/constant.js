export const PRODUCT_CATEGORIES = [
  "Electronics",
  "Fashion",
  "Home & Garden",
  "Furniture",
  "Kitchen",
  "Sports & Outdoors",
  "Books & Media",
  "Toys & Games",
  "Health & Beauty",
  "Automotive",
  "Office Supplies",
  "Pet Supplies",
];

// Transaction types
export const TRANSACTION_TYPES = {
  SALE: "sale",
  PURCHASE: "purchase",
};

// Product status options
export const PRODUCT_STATUS = {
  IN_STOCK: "In Stock",
  LOW_STOCK: "Low Stock",
  OUT_OF_STOCK: "Out of Stock",
};

// Industry options for business onboarding
export const INDUSTRIES = [
  "Retail",
  "Manufacturing",
  "Wholesale",
  "E-commerce",
  "Food & Beverage",
  "Healthcare",
  "Technology",
  "Construction",
  "Education",
  "Hospitality",
  "Other",
];

// Business type options for onboarding
export const BUSINESS_TYPES = [
  "Sole Proprietorship",
  "Partnership",
  "Limited Liability Company (LLC)",
  "Corporation",
  "Cooperative",
  "Non-Profit Organization",
  "Other",
];

// CSV Sample Content for Products Import
export const CSV_SAMPLES = {
  PRODUCTS: {
    content: `name,sku,category,price,stock_quantity,reorder_point,description,image_url
Wireless Mouse,WM001,Electronics,25.99,100,20,Ergonomic wireless mouse with USB receiver,https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=200
Office Chair,OC002,Furniture,199.99,50,10,Ergonomic office chair with lumbar support,https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=200
Laptop Stand,LS003,Electronics,49.99,75,15,Adjustable aluminum laptop stand,https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=200
Desk Lamp,DL004,Home & Garden,35.50,120,25,LED desk lamp with adjustable brightness,https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=200
Coffee Maker,CM005,Kitchen,89.99,60,12,12-cup programmable coffee maker,https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=200
Bluetooth Speaker,BS006,Electronics,79.99,90,18,Portable waterproof bluetooth speaker,https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=200
Running Shoes,RS007,Fashion,125.00,200,40,Professional running shoes with cushioning,https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200
Water Bottle,WB008,Sports & Outdoors,24.99,150,30,Insulated stainless steel water bottle,https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=200`,
    filename: "products_sample.csv",
  },
  SUPPLIERS: {
    content: `company_name,contact_person,email,phone,address,product_skus
Tech Solutions Inc,John Smith,john@techsolutions.com,+1-555-0123,123 Tech Street NY 10001,"WM001,LS003,BS006"
Office Supplies Co,Jane Doe,jane@officesupplies.com,+1-555-0456,456 Supply Ave LA 90001,"OC002,DL004"
Global Electronics,Mike Johnson,mike@globalelec.com,+1-555-0789,789 Electronics Blvd SF 94102,"WM001,BS006,LS003"
Furniture World,Sarah Williams,sarah@furnitureworld.com,+1-555-0321,321 Furniture Lane Chicago IL 60601,OC002
Kitchen Essentials,David Brown,david@kitchenessentials.com,+1-555-0654,654 Kitchen Way Boston MA 02101,CM005
Fashion Hub,Emily Davis,emily@fashionhub.com,+1-555-0987,987 Fashion Ave Miami FL 33101,"RS007,WB008"`,
    filename: "suppliers_sample.csv",
  },
};

// CSV Format Requirements for validation and display
export const CSV_FORMAT_REQUIREMENTS = {
  PRODUCTS: {
    required: [
      "name",
      "sku",
      "category",
      "price",
      "stock_quantity",
      "reorder_point",
    ],
    optional: ["description", "image_url"],
    validations: {
      price: "Must be a positive number",
      stock_quantity: "Must be a positive integer",
      reorder_point: "Must be a positive integer",
      sku: "Must be unique for each product",
      category: `Must be one of: ${PRODUCT_CATEGORIES.join(", ")}`,
    },
  },
  SUPPLIERS: {
    required: ["company_name", "contact_person", "email"],
    optional: ["phone", "address", "product_skus"],
    validations: {
      email: "Must be a valid email address and unique",
      phone: "Format: +1-555-0123 (optional)",
      company_name: "Must be unique",
      product_skus:
        "Comma-separated SKUs of existing products (e.g., WM001,LS003). Products must exist before importing suppliers.",
    },
  },
};

// Date format constants
export const DATE_FORMATS = {
  DISPLAY: "DD/MM/YYYY",
  API: "YYYY-MM-DD",
  TIMESTAMP: "YYYY-MM-DD HH:mm:ss",
};

// Pagination defaults
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  PAGE_SIZE_OPTIONS: [10, 25, 50, 100],
};

// File upload constraints
export const FILE_UPLOAD = {
  MAX_SIZE_MB: 5,
  MAX_SIZE_BYTES: 5 * 1024 * 1024,
  ALLOWED_IMAGE_TYPES: ["image/jpeg", "image/jpg", "image/png", "image/webp"],
  ALLOWED_CSV_TYPES: ["text/csv", "application/vnd.ms-excel"],
};

// API endpoint paths (relative to base URL)

export const API_ENDPOINTS = {
  PRODUCTS: "/products",
  SUPPLIERS: "/suppliers",
  TRANSACTIONS: "/transactions",
  AUTH: {
    LOGIN: "/auth/login",
    SIGNUP: "/auth/signup",
    GOOGLE: "/auth/google",
    ONBOARDING: "/auth/onboarding",
    PROFILE: "/auth/profile",
  },
};

// Local storage keys

export const STORAGE_KEYS = {
  AUTH_TOKEN: "authToken",
  USER: "user",
  HAS_SEEN_DASHBOARD: "hasSeenDashboard",
  THEME: "theme",
  LANGUAGE: "language",
};

// Chart configuration

export const CHART_CONFIG = {
  COLORS: {
    PRIMARY: "#14b8a6",
    SECONDARY: "#0d9488",
    SUCCESS: "#10b981",
    WARNING: "#f59e0b",
    DANGER: "#ef4444",
    INFO: "#3b82f6",
  },
  WEEKS_TO_DISPLAY: 5,
};

// Dashboard setup steps

export const SETUP_STEPS = {
  PRODUCTS: "products",
  SUPPLIERS: "suppliers",
  IMPORT: "import",
  TRANSACTIONS: "transactions",
};

// Error messages

export const ERROR_MESSAGES = {
  REQUIRED_FIELDS: "Please fill in all required fields",
  INVALID_EMAIL: "Please enter a valid email address",
  PASSWORD_MIN_LENGTH: "Password must be at least 6 characters long",
  PASSWORD_MISMATCH: "Passwords do not match",
  NETWORK_ERROR: "Network error. Please check your connection and try again.",
  SERVER_ERROR: "Server error. Please try again later.",
  UNAUTHORIZED: "You are not authorized. Please login again.",
  NOT_FOUND: "Resource not found",
  INVALID_FILE: "Invalid file. Please select a valid file.",
  FILE_TOO_LARGE: `File size must be less than ${FILE_UPLOAD.MAX_SIZE_MB}MB`,
};

// Success messages
export const SUCCESS_MESSAGES = {
  PRODUCT_ADDED: "Product added successfully!",
  PRODUCT_UPDATED: "Product updated successfully!",
  PRODUCT_DELETED: "Product deleted successfully!",
  SUPPLIER_ADDED: "Supplier added successfully!",
  SUPPLIER_UPDATED: "Supplier updated successfully!",
  SUPPLIER_DELETED: "Supplier deleted successfully!",
  TRANSACTION_ADDED: "Transaction recorded successfully!",
  TRANSACTION_DELETED: "Transaction deleted successfully!",
  IMPORT_SUCCESS: "Data imported successfully!",
  LOGIN_SUCCESS: "Login successful! Redirecting...",
  SIGNUP_SUCCESS: "Account created successfully! Redirecting...",
  ONBOARDING_SUCCESS: "Onboarding completed successfully!",
};

// Default image URLs for products
export const DEFAULT_IMAGES = {
  PRODUCT:
    "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=200&h=200&fit=crop",
  AVATAR: "https://ui-avatars.com/api/?name=User&background=14b8a6&color=fff",
  LOGO: "https://ui-avatars.com/api/?name=Business&background=0d9488&color=fff&size=128",
};

// Validation regex patterns

export const REGEX_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE: /^\+?[\d\s\-()]+$/,
  SKU: /^[A-Z0-9\-_]+$/i,
  PRICE: /^\d+(\.\d{1,2})?$/,
  QUANTITY: /^\d+$/,
};

// Dashboard card colors
export const CARD_COLORS = {
  BLUE: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    text: "text-blue-600",
  },
  RED: {
    bg: "bg-red-50",
    border: "border-red-200",
    text: "text-red-600",
  },
  GREEN: {
    bg: "bg-green-50",
    border: "border-green-200",
    text: "text-green-600",
  },
  PURPLE: {
    bg: "bg-purple-50",
    border: "border-purple-200",
    text: "text-purple-600",
  },
  TEAL: {
    bg: "bg-teal-50",
    border: "border-teal-200",
    text: "text-teal-600",
  },
};

export const downloadCSVSample = (type) => {
  const sample = CSV_SAMPLES[type];
  if (!sample) {
    console.error(`Invalid CSV sample type: ${type}`);
    return;
  }

  const blob = new Blob([sample.content], { type: "text/csv;charset=utf-8;" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = sample.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};
