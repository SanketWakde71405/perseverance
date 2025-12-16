// routes/import.js
const express = require("express");
const multer = require("multer");
const csv = require("csv-parser");
const { Readable } = require("stream");
const Product = require("../models/product");
const Supplier = require("../models/supplier");
const Transaction = require("../models/transaction");
const { authenticateToken } = require("./auth");

const router = express.Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "text/csv" || file.originalname.endsWith(".csv")) {
      cb(null, true);
    } else {
      cb(new Error("Only CSV files are allowed"));
    }
  },
});

// Helper function to parse CSV from buffer
const parseCSV = (buffer) => {
  return new Promise((resolve, reject) => {
    const results = [];
    const stream = Readable.from(buffer.toString());

    stream
      .pipe(csv())
      .on("data", (data) => results.push(data))
      .on("end", () => resolve(results))
      .on("error", (error) => reject(error));
  });
};

// Helper function to validate product data
const validateProductRow = (row, index) => {
  const errors = [];
  const requiredFields = [
    "name",
    "sku",
    "category",
    "price",
    "stock_quantity",
    "reorder_point",
  ];

  // Check required fields
  for (const field of requiredFields) {
    if (!row[field] || row[field].trim() === "") {
      errors.push(`Row ${index + 2}: Missing required field '${field}'`);
    }
  }

  // Validate price
  if (row.price && (isNaN(row.price) || parseFloat(row.price) < 0)) {
    errors.push(`Row ${index + 2}: Price must be a positive number`);
  }

  // Validate stock_quantity
  if (
    row.stock_quantity &&
    (isNaN(row.stock_quantity) || parseInt(row.stock_quantity) < 0)
  ) {
    errors.push(`Row ${index + 2}: Stock quantity must be a positive integer`);
  }

  // Validate reorder_point
  if (
    row.reorder_point &&
    (isNaN(row.reorder_point) || parseInt(row.reorder_point) < 0)
  ) {
    errors.push(`Row ${index + 2}: Reorder point must be a positive integer`);
  }

  // Validate image_url if provided
  if (row.image_url && row.image_url.trim() !== "") {
    try {
      new URL(row.image_url);
    } catch (e) {
      errors.push(`Row ${index + 2}: Invalid image URL`);
    }
  }

  return errors;
};

// Helper function to validate supplier data
const validateSupplierRow = (row, index) => {
  const errors = [];
  const requiredFields = ["company_name", "contact_person", "email"];

  // Check required fields
  for (const field of requiredFields) {
    if (!row[field] || row[field].trim() === "") {
      errors.push(`Row ${index + 2}: Missing required field '${field}'`);
    }
  }

  // Validate email format
  if (row.email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(row.email)) {
      errors.push(`Row ${index + 2}: Invalid email format`);
    }
  }

  return errors;
};

// Helper function to validate transaction data
const validateTransactionRow = (row, index) => {
  const errors = [];
  const requiredFields = [
    "type",
    "transaction_date",
    "product_sku",
    "quantity",
    "unit_price",
  ];

  // Check required fields
  for (const field of requiredFields) {
    if (!row[field] || row[field].toString().trim() === "") {
      errors.push(`Row ${index + 2}: Missing required field '${field}'`);
    }
  }

  // Validate type
  if (row.type && !["purchase", "sale"].includes(row.type.toLowerCase())) {
    errors.push(`Row ${index + 2}: Type must be either 'purchase' or 'sale'`);
  }

  // Validate transaction_date format (YYYY-MM-DD)
  if (row.transaction_date) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(row.transaction_date)) {
      errors.push(
        `Row ${index + 2}: Transaction date must be in YYYY-MM-DD format`
      );
    }
  }

  // Validate quantity
  if (row.quantity && (isNaN(row.quantity) || parseInt(row.quantity) <= 0)) {
    errors.push(`Row ${index + 2}: Quantity must be a positive integer`);
  }

  // Validate unit_price
  if (
    row.unit_price &&
    (isNaN(row.unit_price) || parseFloat(row.unit_price) < 0)
  ) {
    errors.push(`Row ${index + 2}: Unit price must be a positive number`);
  }

  // Validate payment_status if provided
  if (row.payment_status) {
    const validStatuses = ["pending", "paid", "partial", "overdue"];
    if (!validStatuses.includes(row.payment_status.toLowerCase())) {
      errors.push(
        `Row ${index + 2}: Payment status must be one of: ${validStatuses.join(
          ", "
        )}`
      );
    }
  }

  // Validate payment_method for sales
  if (row.type && row.type.toLowerCase() === "sale" && !row.payment_method) {
    errors.push(
      `Row ${index + 2}: Payment method is required for sale transactions`
    );
  }

  // Validate numeric fields
  const numericFields = [
    "tax_rate",
    "discount_amount",
    "shipping_cost",
    "item_discount_amount",
    "item_tax_rate",
  ];
  for (const field of numericFields) {
    if (row[field] && row[field].trim() !== "" && isNaN(row[field])) {
      errors.push(`Row ${index + 2}: ${field} must be a number`);
    }
  }

  return errors;
};

// POST /api/import/products - Import products from CSV (PROTECTED)
router.post(
  "/products",
  authenticateToken,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      console.log(
        `📥 Starting product import for user ${req.user.id}, file: ${req.file.originalname}`
      );

      // Parse CSV
      const rows = await parseCSV(req.file.buffer);

      if (rows.length === 0) {
        return res.status(400).json({ error: "CSV file is empty" });
      }

      console.log(`📊 Parsed ${rows.length} rows from CSV`);

      // Validate all rows first
      const validationErrors = [];
      rows.forEach((row, index) => {
        const errors = validateProductRow(row, index);
        validationErrors.push(...errors);
      });

      if (validationErrors.length > 0) {
        return res.status(400).json({
          error: "Validation failed",
          details: validationErrors.slice(0, 10), // Limit to first 10 errors
          totalErrors: validationErrors.length,
        });
      }

      // Import products
      const productModel = new Product(req.db);
      const results = {
        successful: [],
        failed: [],
        skipped: [],
      };

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        try {
          // Check if SKU already exists for this user
          const skuExists = await productModel.skuExists(row.sku, req.user.id);
          if (skuExists) {
            results.skipped.push({
              row: i + 2,
              sku: row.sku,
              reason: "SKU already exists",
            });
            continue;
          }

          // Create product
          const productData = {
            name: row.name.trim(),
            sku: row.sku.trim(),
            category: row.category.trim(),
            price: parseFloat(row.price),
            stock_quantity: parseInt(row.stock_quantity),
            reorder_point: parseInt(row.reorder_point),
            description: row.description ? row.description.trim() : null,
            image_url: row.image_url ? row.image_url.trim() : null,
          };

          const newProduct = await productModel.create(
            req.user.id,
            productData
          );
          results.successful.push({
            row: i + 2,
            sku: row.sku,
            name: row.name,
            id: newProduct.id,
          });
        } catch (error) {
          console.error(`Error importing row ${i + 2}:`, error);
          results.failed.push({
            row: i + 2,
            sku: row.sku,
            error: error.message,
          });
        }
      }

      console.log(`✅ Import complete:`, {
        successful: results.successful.length,
        failed: results.failed.length,
        skipped: results.skipped.length,
      });

      res.status(200).json({
        message: "Product import completed",
        summary: {
          total: rows.length,
          imported: results.successful.length,
          failed: results.failed.length,
          skipped: results.skipped.length,
        },
        details: results,
      });
    } catch (error) {
      console.error("Error importing products:", error);
      res.status(500).json({
        error: "Failed to import products",
        details: error.message,
      });
    }
  }
);

// POST /api/import/suppliers - Import suppliers from CSV (PROTECTED)
router.post(
  "/suppliers",
  authenticateToken,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      console.log(
        `📥 Starting supplier import for user ${req.user.id}, file: ${req.file.originalname}`
      );

      // Parse CSV
      const rows = await parseCSV(req.file.buffer);

      if (rows.length === 0) {
        return res.status(400).json({ error: "CSV file is empty" });
      }

      console.log(`📊 Parsed ${rows.length} rows from CSV`);

      // Validate all rows first
      const validationErrors = [];
      rows.forEach((row, index) => {
        const errors = validateSupplierRow(row, index);
        validationErrors.push(...errors);
      });

      if (validationErrors.length > 0) {
        return res.status(400).json({
          error: "Validation failed",
          details: validationErrors.slice(0, 10),
          totalErrors: validationErrors.length,
        });
      }

      // Import suppliers
      const supplierModel = new Supplier(req.db);
      const productModel = new Product(req.db);
      const results = {
        successful: [],
        failed: [],
        skipped: [],
      };

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        try {
          // Check if email already exists for this user
          const emailExists = await supplierModel.emailExists(
            row.email,
            req.user.id
          );
          if (emailExists) {
            results.skipped.push({
              row: i + 2,
              email: row.email,
              reason: "Email already exists",
            });
            continue;
          }

          // Process product SKUs if provided
          let product_ids = [];
          const warnings = [];

          if (row.product_skus && row.product_skus.trim() !== "") {
            // Parse SKUs (handle both comma-separated and quoted comma-separated)
            const skus = row.product_skus
              .split(",")
              .map((sku) => sku.trim())
              .filter((sku) => sku !== "");

            if (skus.length > 0) {
              // Get product IDs for these SKUs
              const foundProducts = await productModel.getIdsBySkus(
                skus,
                req.user.id
              );

              product_ids = foundProducts.map((p) => p.id);

              // Check for SKUs that weren't found
              const foundSkus = foundProducts.map((p) => p.sku);
              const notFoundSkus = skus.filter(
                (sku) => !foundSkus.includes(sku)
              );

              if (notFoundSkus.length > 0) {
                warnings.push(
                  `Products not found for SKUs: ${notFoundSkus.join(", ")}`
                );
              }
            }
          }

          // Create supplier
          const supplierData = {
            company_name: row.company_name.trim(),
            contact_person: row.contact_person.trim(),
            email: row.email.trim().toLowerCase(),
            phone: row.phone ? row.phone.trim() : null,
            address: row.address ? row.address.trim() : null,
            product_ids: product_ids,
          };

          const newSupplier = await supplierModel.create(
            req.user.id,
            supplierData
          );

          results.successful.push({
            row: i + 2,
            email: row.email,
            company_name: row.company_name,
            id: newSupplier.id,
            associated_products: product_ids.length,
            warnings: warnings.length > 0 ? warnings : undefined,
          });
        } catch (error) {
          console.error(`Error importing row ${i + 2}:`, error);
          results.failed.push({
            row: i + 2,
            email: row.email,
            error: error.message,
          });
        }
      }

      console.log(`✅ Import complete:`, {
        successful: results.successful.length,
        failed: results.failed.length,
        skipped: results.skipped.length,
      });

      res.status(200).json({
        message: "Supplier import completed",
        summary: {
          total: rows.length,
          imported: results.successful.length,
          failed: results.failed.length,
          skipped: results.skipped.length,
        },
        details: results,
      });
    } catch (error) {
      console.error("Error importing suppliers:", error);
      res.status(500).json({
        error: "Failed to import suppliers",
        details: error.message,
      });
    }
  }
);

// POST /api/import/transactions - Import transactions from CSV (PROTECTED)
router.post(
  "/transactions",
  authenticateToken,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      console.log(
        `📥 Starting transaction import for user ${req.user.id}, file: ${req.file.originalname}`
      );

      // Parse CSV
      const rows = await parseCSV(req.file.buffer);

      if (rows.length === 0) {
        return res.status(400).json({ error: "CSV file is empty" });
      }

      console.log(`📊 Parsed ${rows.length} rows from CSV`);

      // Validate all rows first
      const validationErrors = [];
      rows.forEach((row, index) => {
        const errors = validateTransactionRow(row, index);
        validationErrors.push(...errors);
      });

      if (validationErrors.length > 0) {
        return res.status(400).json({
          error: "Validation failed",
          details: validationErrors.slice(0, 10),
          totalErrors: validationErrors.length,
        });
      }

      // Group rows by transaction
      // Rows with the same reference_number belong to the same transaction
      const transactionGroups = new Map();

      rows.forEach((row, index) => {
        const key = row.reference_number || `auto_${index}`;
        if (!transactionGroups.has(key)) {
          transactionGroups.set(key, []);
        }
        transactionGroups.get(key).push({ ...row, originalIndex: index });
      });

      console.log(`📦 Grouped into ${transactionGroups.size} transactions`);

      // Import transactions
      const transactionModel = new Transaction(req.db);
      const productModel = new Product(req.db);
      const supplierModel = new Supplier(req.db);

      const results = {
        successful: [],
        failed: [],
        skipped: [],
      };

      for (const [refNumber, items] of transactionGroups) {
        try {
          const firstRow = items[0];
          const type = firstRow.type.toLowerCase();

          // Get supplier ID if this is a purchase
          let supplier_id = null;
          if (type === "purchase" && firstRow.supplier_email) {
            const supplier = await req.db.get(
              "SELECT id FROM suppliers WHERE email = ? AND user_id = ?",
              [firstRow.supplier_email.toLowerCase().trim(), req.user.id]
            );

            if (!supplier) {
              results.failed.push({
                reference: refNumber,
                rows: items.map((i) => i.originalIndex + 2),
                error: `Supplier with email ${firstRow.supplier_email} not found`,
              });
              continue;
            }
            supplier_id = supplier.id;
          }

          // Process all items for this transaction
          const transactionItems = [];
          let allProductsFound = true;
          const missingProducts = [];

          for (const item of items) {
            // Get product by SKU
            const product = await req.db.get(
              "SELECT id, stock_quantity, name FROM products WHERE sku = ? AND user_id = ?",
              [item.product_sku.trim(), req.user.id]
            );

            if (!product) {
              allProductsFound = false;
              missingProducts.push(item.product_sku);
              continue;
            }

            transactionItems.push({
              product_id: product.id,
              quantity: parseInt(item.quantity),
              unit_price: parseFloat(item.unit_price),
              discount_amount: item.item_discount_amount
                ? parseFloat(item.item_discount_amount)
                : 0,
              tax_rate: item.item_tax_rate ? parseFloat(item.item_tax_rate) : 0,
              notes: item.item_notes || null,
            });
          }

          if (!allProductsFound) {
            results.failed.push({
              reference: refNumber,
              rows: items.map((i) => i.originalIndex + 2),
              error: `Products not found for SKUs: ${missingProducts.join(
                ", "
              )}`,
            });
            continue;
          }

          // Create transaction data
          const transactionData = {
            type: type,
            transaction_date: firstRow.transaction_date,
            supplier_id: supplier_id,
            customer_name: firstRow.customer_name || null,
            customer_email: firstRow.customer_email || null,
            customer_phone: firstRow.customer_phone || null,
            payment_method: firstRow.payment_method || null,
            payment_status: firstRow.payment_status
              ? firstRow.payment_status.toLowerCase()
              : "pending",
            tax_rate: firstRow.tax_rate ? parseFloat(firstRow.tax_rate) : 0,
            discount_amount: firstRow.discount_amount
              ? parseFloat(firstRow.discount_amount)
              : 0,
            shipping_cost: firstRow.shipping_cost
              ? parseFloat(firstRow.shipping_cost)
              : 0,
            notes: firstRow.notes || null,
            reference_number:
              refNumber !== `auto_${items[0].originalIndex}` ? refNumber : null,
            invoice_number: firstRow.invoice_number || null,
            items: transactionItems,
          };

          // Create the transaction
          const newTransaction = await transactionModel.create(
            req.user.id,
            transactionData
          );

          results.successful.push({
            reference: refNumber,
            rows: items.map((i) => i.originalIndex + 2),
            transaction_id: newTransaction.transaction_id,
            type: type,
            items_count: transactionItems.length,
            total_amount: newTransaction.total_amount,
          });
        } catch (error) {
          console.error(`Error importing transaction ${refNumber}:`, error);
          results.failed.push({
            reference: refNumber,
            rows: items.map((i) => i.originalIndex + 2),
            error: error.message,
          });
        }
      }

      console.log(`✅ Import complete:`, {
        successful: results.successful.length,
        failed: results.failed.length,
        skipped: results.skipped.length,
      });

      res.status(200).json({
        message: "Transaction import completed",
        summary: {
          total: transactionGroups.size,
          imported: results.successful.length,
          failed: results.failed.length,
          skipped: results.skipped.length,
        },
        details: results,
      });
    } catch (error) {
      console.error("Error importing transactions:", error);
      res.status(500).json({
        error: "Failed to import transactions",
        details: error.message,
      });
    }
  }
);

// GET /api/import/template/products - Download product CSV template
router.get("/template/products", (req, res) => {
  const template = `name,sku,category,price,stock_quantity,reorder_point,description,image_url
Wireless Mouse,WM001,Electronics,25.99,100,20,Ergonomic wireless mouse with USB receiver,https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=200
Office Chair,OC002,Furniture,199.99,50,10,Ergonomic office chair with lumbar support,https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=200
Laptop Stand,LS003,Electronics,49.99,75,15,Adjustable aluminum laptop stand,https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=200`;

  res.setHeader("Content-Type", "text/csv");
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=products_template.csv"
  );
  res.send(template);
});

// GET /api/import/template/suppliers - Download supplier CSV template
router.get("/template/suppliers", (req, res) => {
  const template = `company_name,contact_person,email,phone,address,product_skus
Tech Solutions Inc,John Smith,john@techsolutions.com,+1-555-0123,123 Tech Street NY 10001,"WM001,LS003,BS006"
Office Supplies Co,Jane Doe,jane@officesupplies.com,+1-555-0456,456 Supply Ave LA 90001,"OC002,DL004"
Global Electronics,Mike Johnson,mike@globalelec.com,+1-555-0789,789 Electronics Blvd SF 94102,"WM001,BS006"`;

  res.setHeader("Content-Type", "text/csv");
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=suppliers_template.csv"
  );
  res.send(template);
});

// GET /api/import/template/transactions - Download transaction CSV template
router.get("/template/transactions", (req, res) => {
  const template = `type,transaction_date,reference_number,product_sku,quantity,unit_price,item_discount_amount,item_tax_rate,item_notes,supplier_email,customer_name,customer_email,customer_phone,payment_method,payment_status,tax_rate,discount_amount,shipping_cost,notes,invoice_number
purchase,2024-01-15,PO-2024-001,WM001,50,20.00,0,10,Bulk order,john@techsolutions.com,,,,,pending,10,0,25.00,Regular monthly restock,
purchase,2024-01-15,PO-2024-001,LS003,30,45.00,5,10,Promotional discount,john@techsolutions.com,,,,,pending,10,0,25.00,Regular monthly restock,
sale,2024-01-20,INV-2024-001,WM001,5,25.99,0,8,,,Acme Corp,orders@acmecorp.com,+1-555-1234,credit_card,paid,8,0,10.00,Corporate order,INV-2024-001
sale,2024-01-20,INV-2024-001,OC002,2,199.99,20,8,Volume discount,,Acme Corp,orders@acmecorp.com,+1-555-1234,credit_card,paid,8,0,10.00,Corporate order,INV-2024-001`;

  res.setHeader("Content-Type", "text/csv");
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=transactions_template.csv"
  );
  res.send(template);
});

module.exports = router;
