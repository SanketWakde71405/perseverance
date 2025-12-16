const jwt = require("jsonwebtoken");

// Simple authentication middleware (optional)
const authenticateToken = (req, res, next) => {
  // Skip authentication for now - can be implemented later
  // This is a placeholder for future authentication implementation
  next();
};

// Rate limiting middleware
const rateLimit = {};

const rateLimiter = (windowMs = 15 * 60 * 1000, max = 100) => {
  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();

    if (!rateLimit[ip]) {
      rateLimit[ip] = { count: 1, resetTime: now + windowMs };
    } else if (now > rateLimit[ip].resetTime) {
      rateLimit[ip] = { count: 1, resetTime: now + windowMs };
    } else {
      rateLimit[ip].count++;
    }

    if (rateLimit[ip].count > max) {
      return res.status(429).json({
        error: "Too many requests",
        message: "Rate limit exceeded. Try again later.",
        resetTime: new Date(rateLimit[ip].resetTime).toISOString(),
      });
    }

    res.setHeader("X-RateLimit-Limit", max);
    res.setHeader(
      "X-RateLimit-Remaining",
      Math.max(0, max - rateLimit[ip].count)
    );
    res.setHeader(
      "X-RateLimit-Reset",
      new Date(rateLimit[ip].resetTime).toISOString()
    );

    next();
  };
};

// Error handler middleware
const errorHandler = (error, req, res, next) => {
  console.error("Error Handler:", {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  // Database errors
  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      error: "Duplicate entry",
      message: "A record with this information already exists",
    });
  }

  if (error.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({
      error: "Invalid reference",
      message: "Referenced record does not exist",
    });
  }

  // Validation errors
  if (error.name === "ValidationError") {
    return res.status(400).json({
      error: "Validation failed",
      details: error.details,
    });
  }

  // Default error response
  res.status(error.status || 500).json({
    error: error.message || "Internal server error",
    ...(process.env.NODE_ENV === "development" && {
      stack: error.stack,
      timestamp: new Date().toISOString(),
    }),
  });
};

module.exports = {
  authenticateToken,
  rateLimiter,
  errorHandler,
};
