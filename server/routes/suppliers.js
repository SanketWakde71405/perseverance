const express = require("express");
const { body, param, query, validationResult } = require("express-validator");
const Supplier = require("../models/supplier");
const { authenticateToken } = require("./auth");
const router = express.Router();

// Validation middleware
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

// Middleware to attach Supplier model to request
router.use((req, res, next) => {
  req.supplierModel = new Supplier(req.db);
  next();
});

// GET /api/suppliers - Get all suppliers (PROTECTED)
router.get("/", authenticateToken, async (req, res) => {
  try {
    console.log("📋 GET /api/suppliers called");
    // Get suppliers for authenticated user only
    const suppliers = await req.supplierModel.getAll(req.user.id);
    res.json({
      message: "Suppliers retrieved successfully",
      data: suppliers,
      count: suppliers.length,
    });
  } catch (error) {
    console.error("Error fetching suppliers:", error);
    res.status(500).json({
      error: "Failed to fetch suppliers",
      details: error.message,
    });
  }
});

// POST /api/suppliers - Add new supplier (PROTECTED)
router.post(
  "/",
  authenticateToken,
  [
    body("company_name").notEmpty().trim().isLength({ min: 1, max: 255 }),
    body("contact_person").notEmpty().trim().isLength({ min: 1, max: 255 }),
    body("email").isEmail().normalizeEmail(),
    body("phone").optional().trim().isLength({ max: 50 }),
    body("address").optional().trim(),
    body("product_ids").optional().isArray(),
    body("product_ids.*").optional().isInt({ min: 1 }),
  ],
  handleValidation,
  async (req, res) => {
    try {
      console.log("📝 POST /api/suppliers called with:", req.body);
      // Create supplier with authenticated user's ID
      const newSupplier = await req.supplierModel.create(req.user.id, req.body);
      res.status(201).json({
        message: "Supplier created successfully",
        data: newSupplier,
      });
    } catch (error) {
      console.error("Error creating supplier:", error);
      if (error.message === "Email already exists") {
        res.status(409).json({ error: "Email already exists" });
      } else if (error.message.startsWith("Invalid product IDs")) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({
          error: "Failed to create supplier",
          details: error.message,
        });
      }
    }
  }
);

// GET /api/suppliers/:id - Get supplier by ID (PROTECTED)
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`📋 GET /api/suppliers/${id} called`);

    // Get supplier only if it belongs to authenticated user
    const supplier = await req.supplierModel.getById(id, req.user.id);

    if (!supplier) {
      return res.status(404).json({ error: "Supplier not found" });
    }

    res.json({
      message: "Supplier retrieved successfully",
      data: supplier,
    });
  } catch (error) {
    console.error("Error fetching supplier:", error);
    res.status(500).json({
      error: "Failed to fetch supplier",
      details: error.message,
    });
  }
});

// PATCH /api/suppliers/:id/details - Update supplier details only (PROTECTED)
router.patch(
  "/:id/details",
  authenticateToken,
  [
    param("id").isInt({ min: 1 }),
    body("company_name").optional().trim().isLength({ min: 1, max: 255 }),
    body("contact_person").optional().trim().isLength({ min: 1, max: 255 }),
    body("email").optional().isEmail().normalizeEmail(),
    body("phone").optional().trim().isLength({ max: 50 }),
    body("address").optional().trim(),
  ],
  handleValidation,
  async (req, res) => {
    try {
      const { id } = req.params;
      console.log(
        `📝 PATCH /api/suppliers/${id}/details called with:`,
        req.body
      );

      // Update only if supplier belongs to authenticated user
      const updatedSupplier = await req.supplierModel.updateDetails(
        id,
        req.user.id,
        req.body
      );

      res.json({
        message: "Supplier details updated successfully",
        data: updatedSupplier,
      });
    } catch (error) {
      console.error("Error updating supplier details:", error);
      if (error.message === "Supplier not found") {
        res.status(404).json({ error: "Supplier not found" });
      } else if (error.message === "Email already exists") {
        res.status(409).json({ error: "Email already exists" });
      } else if (error.message === "No valid fields provided for update") {
        res.status(400).json({
          error: error.message,
          allowedFields: [
            "company_name",
            "contact_person",
            "email",
            "phone",
            "address",
          ],
        });
      } else {
        res.status(500).json({
          error: "Failed to update supplier details",
          details: error.message,
        });
      }
    }
  }
);

// PUT /api/suppliers/:id/products - Update associated products only (PROTECTED)
router.put(
  "/:id/products",
  authenticateToken,
  [
    param("id").isInt({ min: 1 }),
    body("product_ids").isArray().withMessage("product_ids must be an array"),
    body("product_ids.*")
      .isInt({ min: 1 })
      .withMessage("Each product ID must be a positive integer"),
  ],
  handleValidation,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { product_ids } = req.body;

      console.log(`📦 PUT /api/suppliers/${id}/products called with:`, {
        product_ids,
      });

      // Update only if supplier belongs to authenticated user
      const result = await req.supplierModel.updateProducts(
        id,
        req.user.id,
        product_ids
      );

      res.json({
        message: "Supplier product associations updated successfully",
        data: result,
      });
    } catch (error) {
      console.error("Error updating supplier products:", error);
      if (error.message === "Supplier not found") {
        res.status(404).json({ error: "Supplier not found" });
      } else if (error.message.startsWith("Invalid product IDs")) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({
          error: "Failed to update supplier product associations",
          details: error.message,
        });
      }
    }
  }
);

// GET /api/suppliers/:id/products - Get associated products for a supplier (PROTECTED)
router.get("/:id/products", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`📦 GET /api/suppliers/${id}/products called`);

    // Get supplier only if it belongs to authenticated user
    const supplier = await req.supplierModel.getById(id, req.user.id);

    if (!supplier) {
      return res.status(404).json({ error: "Supplier not found" });
    }

    const associatedProducts = await req.supplierModel.getAssociatedProducts(
      id,
      req.user.id
    );

    res.json({
      message: "Associated products retrieved successfully",
      data: {
        supplier: supplier,
        associated_products: associatedProducts,
        total_products: associatedProducts.length,
      },
    });
  } catch (error) {
    console.error("Error fetching supplier products:", error);
    res.status(500).json({
      error: "Failed to fetch supplier products",
      details: error.message,
    });
  }
});

// DELETE /api/suppliers/:id - Delete supplier (PROTECTED)
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🗑️ DELETE /api/suppliers/${id} called`);

    // Delete only if supplier belongs to authenticated user
    const deletedSupplier = await req.supplierModel.delete(id, req.user.id);

    res.json({
      message: "Supplier deleted successfully",
      data: deletedSupplier,
    });
  } catch (error) {
    console.error("Error deleting supplier:", error);
    if (error.message === "Supplier not found") {
      res.status(404).json({ error: "Supplier not found" });
    } else {
      res.status(500).json({
        error: "Failed to delete supplier",
        details: error.message,
      });
    }
  }
});

// Test endpoint to verify the route is working
router.get("/test/ping", (req, res) => {
  console.log("🏓 Suppliers route test ping received");
  res.json({
    message: "Suppliers route is working!",
    timestamp: new Date().toISOString(),
  });
});

console.log("📧 Suppliers router module loaded");
module.exports = router;
