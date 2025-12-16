const express = require("express");
const { body, param, query, validationResult } = require("express-validator");
const Transaction = require("../models/transaction");
const { authenticateToken } = require("./auth");

const router = express.Router();

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: "Validation failed",
      details: errors.array(),
    });
  }
  next();
};

// GET /api/transactions - Get all transactions (PROTECTED)
router.get("/", authenticateToken, async (req, res) => {
  try {
    const transactionModel = new Transaction(req.db);
    const transactions = await transactionModel.findAll(req.user.id);

    res.json({
      message: "Transactions retrieved successfully",
      data: transactions,
    });
  } catch (error) {
    console.error("Error fetching transactions:", error);
    res.status(500).json({ error: "Failed to retrieve transactions" });
  }
});

// GET /api/transactions/:id - Get single transaction with items (PROTECTED)
router.get(
  "/:id",
  authenticateToken,
  [param("id").isInt({ min: 1 }).withMessage("Valid transaction ID required")],
  handleValidation,
  async (req, res) => {
    try {
      const transactionModel = new Transaction(req.db);
      const transaction = await transactionModel.findById(
        parseInt(req.params.id),
        req.user.id
      );

      if (!transaction) {
        return res.status(404).json({ error: "Transaction not found" });
      }

      res.json({
        message: "Transaction retrieved successfully",
        data: transaction,
      });
    } catch (error) {
      console.error("Error fetching transaction:", error);
      res.status(500).json({ error: "Failed to retrieve transaction" });
    }
  }
);

// POST /api/transactions - Record new transaction with multiple items (PROTECTED)
router.post(
  "/",
  authenticateToken,
  [
    body("type")
      .isIn(["sale", "purchase"])
      .withMessage("Type must be 'sale' or 'purchase'"),
    body("transaction_date").isISO8601().withMessage("Valid date required"),

    // Purchase-specific fields
    body("supplier_id")
      .if(body("type").equals("purchase"))
      .isInt({ min: 1 })
      .withMessage("Supplier ID required for purchases"),

    // Sale-specific fields
    body("payment_method")
      .if(body("type").equals("sale"))
      .notEmpty()
      .withMessage("Payment method required for sales")
      .isIn([
        "cash",
        "credit_card",
        "debit_card",
        "upi",
        "net_banking",
        "cheque",
        "other",
      ])
      .withMessage("Invalid payment method"),

    body("customer_name")
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage("Customer name must be 1-100 characters"),

    body("customer_email")
      .optional()
      .isEmail()
      .normalizeEmail()
      .withMessage("Invalid email format"),

    body("customer_phone")
      .optional()
      .matches(/^[0-9+\-\s()]+$/)
      .withMessage("Invalid phone number format"),

    // Financial fields
    body("payment_status")
      .optional()
      .isIn(["pending", "completed", "failed", "refunded", "partial"])
      .withMessage("Invalid payment status"),

    body("tax_rate")
      .optional()
      .isFloat({ min: 0, max: 100 })
      .withMessage("Tax rate must be between 0 and 100"),

    body("discount_amount")
      .optional()
      .isFloat({ min: 0 })
      .withMessage("Discount must be non-negative"),

    body("shipping_cost")
      .optional()
      .isFloat({ min: 0 })
      .withMessage("Shipping cost must be non-negative"),

    body("notes")
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage("Notes must not exceed 500 characters"),

    body("reference_number")
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage("Reference number must not exceed 50 characters"),

    body("invoice_number")
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage("Invoice number must not exceed 50 characters"),

    // Transaction items validation
    body("items")
      .isArray({ min: 1 })
      .withMessage("At least one item is required"),

    body("items.*.product_id")
      .isInt({ min: 1 })
      .withMessage("Valid product ID required for each item"),

    body("items.*.quantity")
      .isInt({ min: 1 })
      .withMessage("Quantity must be at least 1"),

    body("items.*.unit_price")
      .isFloat({ min: 0 })
      .withMessage("Unit price must be non-negative"),

    body("items.*.discount_amount")
      .optional()
      .isFloat({ min: 0 })
      .withMessage("Item discount must be non-negative"),

    body("items.*.tax_rate")
      .optional()
      .isFloat({ min: 0, max: 100 })
      .withMessage("Item tax rate must be between 0 and 100"),

    body("items.*.notes")
      .optional()
      .trim()
      .isLength({ max: 200 })
      .withMessage("Item notes must not exceed 200 characters"),
  ],
  handleValidation,
  async (req, res) => {
    try {
      const transactionModel = new Transaction(req.db);
      const newTransaction = await transactionModel.create(
        req.user.id,
        req.body
      );

      res.status(201).json({
        message: "Transaction recorded successfully",
        data: newTransaction,
      });
    } catch (error) {
      console.error("Error creating transaction:", error);

      if (
        error.message.includes("not found") ||
        error.message.includes("does not belong to you")
      ) {
        return res.status(404).json({ error: error.message });
      }
      if (
        error.message.includes("Insufficient stock") ||
        error.message.includes("required for") ||
        error.message.includes("must have at least")
      ) {
        return res.status(400).json({ error: error.message });
      }

      res.status(500).json({ error: "Failed to record transaction" });
    }
  }
);

// PATCH /api/transactions/:id - Update transaction header (PROTECTED)
router.patch(
  "/:id",
  authenticateToken,
  [
    param("id").isInt({ min: 1 }).withMessage("Valid transaction ID required"),
    body("payment_status")
      .optional()
      .isIn(["pending", "completed", "failed", "refunded", "partial"])
      .withMessage("Invalid payment status"),
    body("amount_paid")
      .optional()
      .isFloat({ min: 0 })
      .withMessage("Amount paid must be non-negative"),
    body("notes")
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage("Notes must not exceed 500 characters"),
    body("reference_number")
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage("Reference number must not exceed 50 characters"),
    body("invoice_number")
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage("Invoice number must not exceed 50 characters"),
    body("customer_name")
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage("Customer name must be 1-100 characters"),
    body("customer_email")
      .optional()
      .isEmail()
      .normalizeEmail()
      .withMessage("Invalid email format"),
    body("customer_phone")
      .optional()
      .matches(/^[0-9+\-\s()]+$/)
      .withMessage("Invalid phone number format"),
  ],
  handleValidation,
  async (req, res) => {
    try {
      const transactionModel = new Transaction(req.db);
      const updatedTransaction = await transactionModel.update(
        parseInt(req.params.id),
        req.user.id,
        req.body
      );

      res.json({
        message: "Transaction updated successfully",
        data: updatedTransaction,
      });
    } catch (error) {
      console.error("Error updating transaction:", error);

      if (
        error.message.includes("not found") ||
        error.message.includes("does not belong to you")
      ) {
        return res.status(404).json({ error: error.message });
      }
      if (error.message.includes("No valid fields")) {
        return res.status(400).json({ error: error.message });
      }

      res.status(500).json({ error: "Failed to update transaction" });
    }
  }
);

// DELETE /api/transactions/:id - Delete a transaction (PROTECTED)
router.delete(
  "/:id",
  authenticateToken,
  [param("id").isInt({ min: 1 }).withMessage("Valid transaction ID required")],
  handleValidation,
  async (req, res) => {
    try {
      const transactionModel = new Transaction(req.db);
      const result = await transactionModel.delete(
        parseInt(req.params.id),
        req.user.id
      );

      res.json({
        message: "Transaction deleted successfully",
        data: result,
      });
    } catch (error) {
      console.error("Error deleting transaction:", error);

      if (
        error.message.includes("not found") ||
        error.message.includes("does not belong to you")
      ) {
        return res.status(404).json({ error: error.message });
      }
      if (error.message.includes("Cannot delete")) {
        return res.status(400).json({ error: error.message });
      }

      res.status(500).json({ error: "Failed to delete transaction" });
    }
  }
);

// GET /api/transactions/product/:productId - Get transactions by product (PROTECTED)
router.get(
  "/product/:productId",
  authenticateToken,
  [param("productId").isInt({ min: 1 })],
  handleValidation,
  async (req, res) => {
    try {
      const transactionModel = new Transaction(req.db);
      const items = await transactionModel.findByProductId(
        parseInt(req.params.productId),
        req.user.id
      );

      res.json({
        message: "Product transaction items retrieved successfully",
        data: items,
      });
    } catch (error) {
      console.error("Error fetching product transactions:", error);
      res
        .status(500)
        .json({ error: "Failed to retrieve product transactions" });
    }
  }
);

// GET /api/transactions/supplier/:supplierId - Get transactions by supplier (PROTECTED)
router.get(
  "/supplier/:supplierId",
  authenticateToken,
  [param("supplierId").isInt({ min: 1 })],
  handleValidation,
  async (req, res) => {
    try {
      const transactionModel = new Transaction(req.db);
      const transactions = await transactionModel.findBySupplier(
        parseInt(req.params.supplierId),
        req.user.id
      );

      res.json({
        message: "Supplier transactions retrieved successfully",
        data: transactions,
      });
    } catch (error) {
      console.error("Error fetching supplier transactions:", error);
      res
        .status(500)
        .json({ error: "Failed to retrieve supplier transactions" });
    }
  }
);

// GET /api/transactions/payment-status/:status - Get by payment status (PROTECTED)
router.get(
  "/payment-status/:status",
  authenticateToken,
  [
    param("status").isIn([
      "pending",
      "completed",
      "failed",
      "refunded",
      "partial",
    ]),
  ],
  handleValidation,
  async (req, res) => {
    try {
      const transactionModel = new Transaction(req.db);
      const transactions = await transactionModel.findByPaymentStatus(
        req.params.status,
        req.user.id
      );

      res.json({
        message: "Transactions by payment status retrieved successfully",
        data: transactions,
      });
    } catch (error) {
      console.error("Error fetching transactions by payment status:", error);
      res.status(500).json({ error: "Failed to retrieve transactions" });
    }
  }
);

// GET /api/transactions/date-range - Get by date range (PROTECTED)
router.get(
  "/date-range",
  authenticateToken,
  [
    query("start_date").isISO8601().withMessage("Valid start date required"),
    query("end_date").isISO8601().withMessage("Valid end date required"),
  ],
  handleValidation,
  async (req, res) => {
    try {
      const transactionModel = new Transaction(req.db);
      const transactions = await transactionModel.findByDateRange(
        req.query.start_date,
        req.query.end_date,
        req.user.id
      );

      res.json({
        message: "Transactions retrieved successfully",
        data: transactions,
      });
    } catch (error) {
      console.error("Error fetching transactions by date range:", error);
      res.status(500).json({ error: "Failed to retrieve transactions" });
    }
  }
);

// GET /api/transactions/reports/sales - Get sales report (PROTECTED)
router.get(
  "/reports/sales",
  authenticateToken,
  [
    query("start_date")
      .optional()
      .isISO8601()
      .withMessage("Invalid start date"),
    query("end_date").optional().isISO8601().withMessage("Invalid end date"),
  ],
  handleValidation,
  async (req, res) => {
    try {
      const transactionModel = new Transaction(req.db);
      const { start_date, end_date } = req.query;

      const startDate =
        start_date ||
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const endDate = end_date || new Date().toISOString();

      const salesReport = await transactionModel.getSalesReport(
        startDate,
        endDate,
        req.user.id
      );

      res.json({
        message: "Sales report generated successfully",
        data: {
          period: { start_date: startDate, end_date: endDate },
          report: salesReport,
        },
      });
    } catch (error) {
      console.error("Error generating sales report:", error);
      res.status(500).json({ error: "Failed to generate sales report" });
    }
  }
);

// GET /api/transactions/reports/purchases - Get purchase report (PROTECTED)
router.get(
  "/reports/purchases",
  authenticateToken,
  [
    query("start_date")
      .optional()
      .isISO8601()
      .withMessage("Invalid start date"),
    query("end_date").optional().isISO8601().withMessage("Invalid end date"),
  ],
  handleValidation,
  async (req, res) => {
    try {
      const transactionModel = new Transaction(req.db);
      const { start_date, end_date } = req.query;

      const startDate =
        start_date ||
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const endDate = end_date || new Date().toISOString();

      const purchaseReport = await transactionModel.getPurchaseReport(
        startDate,
        endDate,
        req.user.id
      );

      res.json({
        message: "Purchase report generated successfully",
        data: {
          period: { start_date: startDate, end_date: endDate },
          report: purchaseReport,
        },
      });
    } catch (error) {
      console.error("Error generating purchase report:", error);
      res.status(500).json({ error: "Failed to generate purchase report" });
    }
  }
);

// GET /api/transactions/reports/financial - Get financial summary (PROTECTED)
router.get(
  "/reports/financial",
  authenticateToken,
  [
    query("start_date")
      .optional()
      .isISO8601()
      .withMessage("Invalid start date"),
    query("end_date").optional().isISO8601().withMessage("Invalid end date"),
  ],
  handleValidation,
  async (req, res) => {
    try {
      const transactionModel = new Transaction(req.db);
      const { start_date, end_date } = req.query;

      const startDate =
        start_date ||
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const endDate = end_date || new Date().toISOString();

      const financialSummary = await transactionModel.getFinancialSummary(
        startDate,
        endDate,
        req.user.id
      );

      res.json({
        message: "Financial summary generated successfully",
        data: financialSummary,
      });
    } catch (error) {
      console.error("Error generating financial summary:", error);
      res.status(500).json({ error: "Failed to generate financial summary" });
    }
  }
);

module.exports = router;
