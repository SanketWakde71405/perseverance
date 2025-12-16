class Supplier {
  constructor(db) {
    this.db = db;
  }

  // Get all suppliers (USER-SPECIFIC)
  async getAll(userId) {
    const suppliers = await this.db.all(
      "SELECT * FROM suppliers WHERE user_id = ? ORDER BY company_name",
      [userId]
    );
    return suppliers;
  }

  // Get supplier by ID (USER-SPECIFIC)
  async getById(id, userId) {
    const supplier = await this.db.get(
      "SELECT * FROM suppliers WHERE id = ? AND user_id = ?",
      [id, userId]
    );
    return supplier;
  }

  // Get supplier with associated products (USER-SPECIFIC)
  async getByIdWithProducts(id, userId) {
    const supplier = await this.getById(id, userId);
    if (!supplier) {
      return null;
    }

    const associatedProducts = await this.getAssociatedProducts(id, userId);
    return {
      ...supplier,
      associated_products: associatedProducts,
    };
  }

  // Get associated products for a supplier (USER-SPECIFIC)
  async getAssociatedProducts(supplierId, userId) {
    const products = await this.db.all(
      `
      SELECT p.id, p.name, p.sku, p.price, p.category, p.stock_quantity
      FROM products p
      INNER JOIN supplier_products sp ON p.id = sp.product_id
      WHERE sp.supplier_id = ? AND p.user_id = ?
      ORDER BY p.name
      `,
      [supplierId, userId]
    );
    return products;
  }

  // Check if email exists for a specific user
  async emailExists(email, userId, excludeId = null) {
    const query = excludeId
      ? "SELECT id FROM suppliers WHERE email = ? AND user_id = ? AND id != ?"
      : "SELECT id FROM suppliers WHERE email = ? AND user_id = ?";
    const params = excludeId ? [email, userId, excludeId] : [email, userId];
    const result = await this.db.get(query, params);
    return !!result;
  }

  // Validate product IDs exist and belong to user
  async validateProductIds(productIds, userId) {
    if (productIds.length === 0) {
      return { valid: true, invalidIds: [] };
    }

    const placeholders = productIds.map(() => "?").join(",");
    const validProducts = await this.db.all(
      `SELECT id FROM products WHERE id IN (${placeholders}) AND user_id = ?`,
      [...productIds, userId]
    );

    const validIds = validProducts.map((p) => p.id);
    const invalidIds = productIds.filter((id) => !validIds.includes(id));

    return {
      valid: invalidIds.length === 0,
      invalidIds: invalidIds,
    };
  }

  // Create new supplier (USER-SPECIFIC)
  async create(userId, supplierData) {
    const {
      company_name,
      contact_person,
      email,
      phone,
      address,
      product_ids = [],
    } = supplierData;

    // Check if email already exists for this user
    if (await this.emailExists(email, userId)) {
      throw new Error("Email already exists");
    }

    // Insert supplier with user_id
    const result = await this.db.run(
      `INSERT INTO suppliers (user_id, company_name, contact_person, email, phone, address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, company_name, contact_person, email, phone, address]
    );

    const supplierId = result.lastID;

    // Associate products if provided
    if (product_ids.length > 0) {
      const validation = await this.validateProductIds(product_ids, userId);
      if (!validation.valid) {
        // Rollback by deleting the supplier
        await this.db.run("DELETE FROM suppliers WHERE id = ?", [supplierId]);
        throw new Error(
          `Invalid product IDs: ${validation.invalidIds.join(", ")}`
        );
      }

      await this.associateProducts(supplierId, product_ids);
    }

    // Fetch and return the created supplier
    return await this.getById(supplierId, userId);
  }

  // Update supplier details only (USER-SPECIFIC)
  async updateDetails(id, userId, updates) {
    // Check if supplier exists and belongs to user
    const existingSupplier = await this.getById(id, userId);
    if (!existingSupplier) {
      throw new Error("Supplier not found");
    }

    // Check if email already exists for this user
    if (updates.email && (await this.emailExists(updates.email, userId, id))) {
      throw new Error("Email already exists");
    }

    // Build dynamic update query
    const allowedFields = [
      "company_name",
      "contact_person",
      "email",
      "phone",
      "address",
    ];

    const updateFields = [];
    const updateValues = [];

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        updateFields.push(`${field} = ?`);
        updateValues.push(updates[field]);
      }
    }

    if (updateFields.length === 0) {
      throw new Error("No valid fields provided for update");
    }

    updateFields.push("updated_at = CURRENT_TIMESTAMP");
    updateValues.push(id, userId);

    const updateQuery = `UPDATE suppliers SET ${updateFields.join(
      ", "
    )} WHERE id = ? AND user_id = ?`;
    await this.db.run(updateQuery, updateValues);

    // Return updated supplier with products
    return await this.getByIdWithProducts(id, userId);
  }

  // Associate products with supplier
  async associateProducts(supplierId, productIds) {
    for (const productId of productIds) {
      await this.db.run(
        "INSERT INTO supplier_products (supplier_id, product_id) VALUES (?, ?)",
        [supplierId, productId]
      );
    }
  }

  // Update associated products (USER-SPECIFIC)
  async updateProducts(id, userId, productIds) {
    // Check if supplier exists and belongs to user
    const existingSupplier = await this.getById(id, userId);
    if (!existingSupplier) {
      throw new Error("Supplier not found");
    }

    // Validate product IDs belong to user
    const validation = await this.validateProductIds(productIds, userId);
    if (!validation.valid) {
      throw new Error(
        `Invalid product IDs: ${validation.invalidIds.join(", ")}`
      );
    }

    // Remove all existing associations
    await this.db.run("DELETE FROM supplier_products WHERE supplier_id = ?", [
      id,
    ]);

    // Add new associations
    if (productIds.length > 0) {
      await this.associateProducts(id, productIds);
    }

    // Update supplier's timestamp
    await this.db.run(
      "UPDATE suppliers SET updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?",
      [id, userId]
    );

    // Get updated products
    const updatedProducts = await this.getAssociatedProducts(id, userId);

    return {
      supplier_id: parseInt(id),
      associated_products: updatedProducts,
      total_products: updatedProducts.length,
    };
  }

  // Delete supplier (USER-SPECIFIC)
  async delete(id, userId) {
    // Check if supplier exists and belongs to user
    const existingSupplier = await this.getById(id, userId);
    if (!existingSupplier) {
      throw new Error("Supplier not found");
    }

    // Delete associated product relationships first
    await this.db.run("DELETE FROM supplier_products WHERE supplier_id = ?", [
      id,
    ]);

    // Delete the supplier
    await this.db.run("DELETE FROM suppliers WHERE id = ? AND user_id = ?", [
      id,
      userId,
    ]);

    return existingSupplier;
  }
}

module.exports = Supplier;
