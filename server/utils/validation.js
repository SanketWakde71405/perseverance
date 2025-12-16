// Custom validation functions
const isValidSKU = (sku) => {
  // SKU format: 2-3 letters, dash, 4 digits, dash, 2 letters
  const skuRegex = /^[A-Z]{2,3}-\d{4}-[A-Z]{2}$/;
  return skuRegex.test(sku);
};

const isValidPhone = (phone) => {
  // Basic phone validation - allows various formats
  const phoneRegex = /^[\+]?[\d\s\-\(\)]{8,}$/;
  return phoneRegex.test(phone);
};

const isValidCategory = (category) => {
  const validCategories = [
    "Electronics",
    "Fashion",
    "Home & Garden",
    "Furniture",
    "Kitchen",
    "Sports",
    "Books",
    "Automotive",
    "Beauty",
    "Health",
  ];
  return validCategories.includes(category);
};

const isValidTransactionType = (type) => {
  return ["sale", "purchase"].includes(type);
};

// Sanitization functions
const sanitizeString = (str) => {
  if (typeof str !== "string") return "";
  return str.trim().replace(/[<>]/g, "");
};

const sanitizeNumber = (num, min = 0) => {
  const parsed = parseFloat(num);
  if (isNaN(parsed) || parsed < min) return min;
  return parsed;
};

const sanitizeInteger = (num, min = 0) => {
  const parsed = parseInt(num);
  if (isNaN(parsed) || parsed < min) return min;
  return parsed;
};

// Data transformation functions
const formatPrice = (price) => {
  return parseFloat(price).toFixed(2);
};

const formatDate = (date) => {
  const d = new Date(date);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().split("T")[0];
};

const generateSKU = (name, category) => {
  const namePrefix = name
    .replace(/[^a-zA-Z]/g, "")
    .substring(0, 2)
    .toUpperCase();
  const categoryPrefix = category
    .replace(/[^a-zA-Z]/g, "")
    .substring(0, 1)
    .toUpperCase();
  const randomNum = Math.floor(Math.random() * 9000) + 1000;
  const randomSuffix = Math.random().toString(36).substring(2, 4).toUpperCase();

  return `${namePrefix}${categoryPrefix}-${randomNum}-${randomSuffix}`;
};

// Complex validation functions
const validateProductData = (data) => {
  const errors = [];

  if (!data.name || data.name.trim().length === 0) {
    errors.push("Product name is required");
  }

  if (!data.sku || !isValidSKU(data.sku)) {
    errors.push("Valid SKU is required (format: AB-1234-CD)");
  }

  if (!data.category || !isValidCategory(data.category)) {
    errors.push("Valid category is required");
  }

  if (data.price === undefined || data.price < 0) {
    errors.push("Valid price is required");
  }

  if (data.stock_quantity === undefined || data.stock_quantity < 0) {
    errors.push("Valid stock quantity is required");
  }

  if (data.reorder_point === undefined || data.reorder_point < 0) {
    errors.push("Valid reorder point is required");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

const validateSupplierData = (data) => {
  const errors = [];

  if (!data.company_name || data.company_name.trim().length === 0) {
    errors.push("Company name is required");
  }

  if (!data.contact_person || data.contact_person.trim().length === 0) {
    errors.push("Contact person is required");
  }

  if (!data.email || !/\S+@\S+\.\S+/.test(data.email)) {
    errors.push("Valid email is required");
  }

  if (data.phone && !isValidPhone(data.phone)) {
    errors.push("Valid phone number format is required");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

const validateTransactionData = (data) => {
  const errors = [];

  if (!data.product_id || data.product_id < 1) {
    errors.push("Valid product ID is required");
  }

  if (!data.type || !isValidTransactionType(data.type)) {
    errors.push("Valid transaction type is required (sale or purchase)");
  }

  if (!data.quantity || data.quantity < 1) {
    errors.push("Valid quantity is required");
  }

  if (data.unit_price === undefined || data.unit_price < 0) {
    errors.push("Valid unit price is required");
  }

  if (!data.transaction_date) {
    errors.push("Transaction date is required");
  } else {
    const date = new Date(data.transaction_date);
    if (isNaN(date.getTime())) {
      errors.push("Valid transaction date is required");
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

// Response formatting
const formatSuccessResponse = (data, message = "Success") => {
  return {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  };
};

const formatErrorResponse = (message, errors = null, statusCode = 400) => {
  const response = {
    success: false,
    error: message,
    timestamp: new Date().toISOString(),
  };

  if (errors) {
    response.details = errors;
  }

  return response;
};

module.exports = {
  isValidSKU,
  isValidPhone,
  isValidCategory,
  isValidTransactionType,
  sanitizeString,
  sanitizeNumber,
  sanitizeInteger,
  formatPrice,
  formatDate,
  generateSKU,
  validateProductData,
  validateSupplierData,
  validateTransactionData,
  formatSuccessResponse,
  formatErrorResponse,
};
