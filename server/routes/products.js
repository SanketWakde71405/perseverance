const express = require("express");
const { body, param, query, validationResult } = require("express-validator");
const Product = require("../models/product");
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

// Middleware to attach Product model to request
router.use((req, res, next) => {
  req.productModel = new Product(req.db);
  next();
});

// GET /api/products - Get all products with filtering (PROTECTED)
router.get(
  "/",
  authenticateToken,
  [
    query("category").optional().isString().trim(),
    query("status").optional().isIn(["In Stock", "Low Stock", "Out of Stock"]),
    query("search").optional().isString().trim(),
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
  ],
  handleValidation,
  async (req, res) => {
    try {
      // Use authenticated user's ID
      const result = await req.productModel.getAll(req.user.id, req.query);
      res.json(result);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({
        error: "Failed to fetch products",
        details: error.message,
      });
    }
  }
);

// POST /api/products - Add new product (PROTECTED)
router.post(
  "/",
  authenticateToken,
  [
    body("name").notEmpty().trim().isLength({ min: 1, max: 255 }),
    body("sku").notEmpty().trim().isLength({ min: 1, max: 100 }),
    body("category").notEmpty().trim().isLength({ min: 1, max: 100 }),
    body("price").isFloat({ min: 0 }),
    body("stock_quantity").isInt({ min: 0 }),
    body("reorder_point").isInt({ min: 0 }),
    body("description").optional().isString().trim(),
    body("image_url").optional().isURL(),
  ],
  handleValidation,
  async (req, res) => {
    try {
      // Create product with authenticated user's ID
      const newProduct = await req.productModel.create(req.user.id, req.body);
      res.status(201).json({
        message: "Product created successfully",
        data: newProduct,
      });
    } catch (error) {
      console.error("Error creating product:", error);
      if (error.message === "SKU already exists") {
        res.status(409).json({ error: "SKU already exists" });
      } else {
        res.status(500).json({
          error: "Failed to create product",
          details: error.message,
        });
      }
    }
  }
);

// PUT /api/products/:id - Update product (PROTECTED)
router.put(
  "/:id",
  authenticateToken,
  [
    param("id").isInt({ min: 1 }),
    body("name").notEmpty().trim().isLength({ min: 1, max: 255 }),
    body("sku").notEmpty().trim().isLength({ min: 1, max: 100 }),
    body("category").notEmpty().trim().isLength({ min: 1, max: 100 }),
    body("price").isFloat({ min: 0 }),
    body("stock_quantity").isInt({ min: 0 }),
    body("reorder_point").isInt({ min: 0 }),
    body("description").optional().isString().trim(),
    body("image_url").optional().isURL(),
  ],
  handleValidation,
  async (req, res) => {
    try {
      const { id } = req.params;
      // Update only if product belongs to authenticated user
      const updatedProduct = await req.productModel.update(
        id,
        req.user.id,
        req.body
      );
      res.json({
        message: "Product updated successfully",
        data: updatedProduct,
      });
    } catch (error) {
      console.error("Error updating product:", error);
      if (error.message === "Product not found") {
        res.status(404).json({ error: "Product not found" });
      } else if (error.message === "SKU already exists") {
        res.status(409).json({ error: "SKU already exists" });
      } else {
        res.status(500).json({
          error: "Failed to update product",
          details: error.message,
        });
      }
    }
  }
);

// DELETE /api/products/:id - Delete product (PROTECTED)
router.delete(
  "/:id",
  authenticateToken,
  [param("id").isInt({ min: 1 })],
  handleValidation,
  async (req, res) => {
    try {
      const { id } = req.params;
      // Delete only if product belongs to authenticated user
      await req.productModel.delete(id, req.user.id);
      res.json({
        message: "Product deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting product:", error);
      if (error.message === "Product not found") {
        res.status(404).json({ error: "Product not found" });
      } else {
        res.status(500).json({
          error: "Failed to delete product",
          details: error.message,
        });
      }
    }
  }
);

module.exports = router;
