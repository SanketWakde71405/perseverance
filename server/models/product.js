class Product {
  constructor(db) {
    this.db = db;
  }

  // Helper function to determine stock status
  static determineStatus(stockQuantity, reorderPoint) {
    if (stockQuantity === 0) {
      return "Out of Stock";
    } else if (stockQuantity <= reorderPoint) {
      return "Low Stock";
    } else {
      return "In Stock";
    }
  }

  // Add status to product object
  static addStatus(product) {
    return {
      ...product,
      status: Product.determineStatus(
        product.stock_quantity,
        product.reorder_point
      ),
    };
  }

  // Get all products with filtering and pagination (USER-SPECIFIC)
  async getAll(userId, filters = {}) {
    const { category, status, search, page = 1, limit = 50 } = filters;
    const offset = (page - 1) * limit;

    let query = `
      SELECT id, name, sku, category, price, stock_quantity, 
             reorder_point, description, image_url,
             created_at, updated_at
      FROM products WHERE user_id = ?
    `;
    const params = [userId];

    // Add filters
    if (category) {
      query += " AND category = ?";
      params.push(category);
    }

    if (search) {
      query += " AND (name LIKE ? OR sku LIKE ? OR description LIKE ?)";
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    // Count total records for pagination
    const countQuery = query.replace(
      "SELECT id, name, sku, category, price, stock_quantity, reorder_point, description, image_url, created_at, updated_at FROM",
      "SELECT COUNT(*) as total FROM"
    );

    const countResult = await this.db.get(countQuery, params);
    const total = countResult ? countResult.total : 0;

    // Add pagination
    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
    params.push(parseInt(limit), parseInt(offset));

    // Execute the main query
    const products = await this.db.all(query, params);

    // Add calculated status and filter by status if needed
    const processedProducts = products.map((product) =>
      Product.addStatus(product)
    );

    // Filter by status if specified (after calculating status)
    let filteredProducts = processedProducts;
    if (status) {
      filteredProducts = processedProducts.filter(
        (product) => product.status === status
      );
    }

    return {
      data: filteredProducts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: status ? filteredProducts.length : total,
        pages: Math.ceil((status ? filteredProducts.length : total) / limit),
      },
    };
  }

  // Get product by ID (USER-SPECIFIC)
  async getById(id, userId) {
    const product = await this.db.get(
      "SELECT * FROM products WHERE id = ? AND user_id = ?",
      [id, userId]
    );
    return product ? Product.addStatus(product) : null;
  }

  // Check if SKU exists for a specific user
  async skuExists(sku, userId, excludeId = null) {
    const query = excludeId
      ? "SELECT id FROM products WHERE sku = ? AND user_id = ? AND id != ?"
      : "SELECT id FROM products WHERE sku = ? AND user_id = ?";
    const params = excludeId ? [sku, userId, excludeId] : [sku, userId];
    const result = await this.db.get(query, params);
    return !!result;
  }

  // Create new product (USER-SPECIFIC)
  async create(userId, productData) {
    const {
      name,
      sku,
      category,
      price,
      stock_quantity,
      reorder_point,
      description,
      image_url,
    } = productData;

    // Check if SKU already exists for this user
    if (await this.skuExists(sku, userId)) {
      throw new Error("SKU already exists");
    }

    // Insert new product with user_id
    const result = await this.db.run(
      `INSERT INTO products 
       (user_id, name, sku, category, price, stock_quantity, reorder_point, description, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        name,
        sku,
        category,
        price,
        stock_quantity,
        reorder_point,
        description || null,
        image_url || null,
      ]
    );

    // Fetch and return the created product
    return await this.getById(result.lastID, userId);
  }

  // Update product (USER-SPECIFIC)
  async update(id, userId, productData) {
    const {
      name,
      sku,
      category,
      price,
      stock_quantity,
      reorder_point,
      description,
      image_url,
    } = productData;

    // Check if product exists and belongs to user
    const existingProduct = await this.getById(id, userId);
    if (!existingProduct) {
      throw new Error("Product not found");
    }

    // Check if SKU already exists for this user
    if (await this.skuExists(sku, userId, id)) {
      throw new Error("SKU already exists");
    }

    // Update product
    await this.db.run(
      `UPDATE products 
       SET name = ?, sku = ?, category = ?, price = ?, stock_quantity = ?, 
           reorder_point = ?, description = ?, image_url = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?`,
      [
        name,
        sku,
        category,
        price,
        stock_quantity,
        reorder_point,
        description || null,
        image_url || null,
        id,
        userId,
      ]
    );

    // Fetch and return the updated product
    return await this.getById(id, userId);
  }

  // Delete product (USER-SPECIFIC)
  async delete(id, userId) {
    // Check if product exists and belongs to user
    const existingProduct = await this.getById(id, userId);
    if (!existingProduct) {
      throw new Error("Product not found");
    }

    // Delete product
    await this.db.run("DELETE FROM products WHERE id = ? AND user_id = ?", [
      id,
      userId,
    ]);
    return true;
  }

  async getIdsBySkus(skus, userId) {
    if (!skus || skus.length === 0) {
      return [];
    }

    const placeholders = skus.map(() => "?").join(",");
    const products = await this.db.all(
      `SELECT id, sku FROM products WHERE sku IN (${placeholders}) AND user_id = ?`,
      [...skus, userId]
    );

    return products;
  }
}

module.exports = Product;
