class Transaction {
  constructor(db) {
    this.db = db;
  }

  // Helper function to generate transaction ID
  generateTransactionId() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0");
    return `T${timestamp}${random}`;
  }

  // Get all transactions with items (USER-SPECIFIC)
  async findAll(userId) {
    const transactions = await this.db.all(
      `SELECT 
        t.*,
        s.company_name as supplier_name,
        s.id as supplier_id,
        COUNT(ti.id) as item_count
      FROM transactions t
      LEFT JOIN suppliers s ON t.supplier_id = s.id
      LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
      WHERE t.user_id = ?
      GROUP BY t.id
      ORDER BY t.transaction_date DESC`,
      [userId]
    );

    for (let transaction of transactions) {
      transaction.items = await this.getTransactionItems(transaction.id);
    }

    return transactions;
  }

  // Find transaction by ID with all items (USER-SPECIFIC)
  async findById(id, userId) {
    const transaction = await this.db.get(
      `SELECT 
        t.*,
        s.company_name as supplier_name,
        s.id as supplier_id
       FROM transactions t
       LEFT JOIN suppliers s ON t.supplier_id = s.id
       WHERE t.id = ? AND t.user_id = ?`,
      [id, userId]
    );

    if (transaction) {
      transaction.items = await this.getTransactionItems(id);
    }

    return transaction;
  }

  // Get all items for a transaction
  async getTransactionItems(transactionId) {
    return await this.db.all(
      `SELECT 
        ti.*,
        p.name as product_name,
        p.sku as product_sku,
        p.category as product_category
      FROM transaction_items ti
      INNER JOIN products p ON ti.product_id = p.id
      WHERE ti.transaction_id = ?
      ORDER BY ti.id`,
      [transactionId]
    );
  }

  // Update product stock based on transaction
  async updateProductStock(userId, items, type, operation = "add") {
    for (let item of items) {
      // Calculate stock change based on transaction type and operation
      let stockChange;
      if (operation === "add") {
        // Adding transaction: sale reduces stock, purchase increases stock
        stockChange = type === "sale" ? -item.quantity : item.quantity;
      } else {
        // Reversing transaction: opposite of add
        stockChange = type === "sale" ? item.quantity : -item.quantity;
      }

      await this.db.run(
        "UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ? AND user_id = ?",
        [stockChange, item.product_id, userId]
      );
    }
  }

  // Create new transaction with multiple products (USER-SPECIFIC)
  async create(userId, transactionData) {
    const {
      type,
      transaction_date,
      supplier_id = null,
      customer_name = null,
      customer_email = null,
      customer_phone = null,
      payment_method = null,
      payment_status = "pending",
      tax_rate = 0,
      discount_amount = 0,
      shipping_cost = 0,
      notes = null,
      reference_number = null,
      invoice_number = null,
      items = [],
    } = transactionData;

    if (!items || items.length === 0) {
      throw new Error("Transaction must have at least one item");
    }

    await this.db.run("BEGIN TRANSACTION");

    try {
      // Validate type-specific requirements
      if (type === "purchase" && !supplier_id) {
        throw new Error("Supplier is required for purchase transactions");
      }

      if (type === "sale" && !payment_method) {
        throw new Error("Payment method is required for sale transactions");
      }

      // For purchases, verify supplier exists and belongs to user
      if (type === "purchase" && supplier_id) {
        const supplier = await this.db.get(
          "SELECT id FROM suppliers WHERE id = ? AND user_id = ?",
          [supplier_id, userId]
        );
        if (!supplier) {
          throw new Error("Supplier not found or does not belong to you");
        }
      }

      // Validate all products and check stock for sales
      let calculatedSubtotal = 0;
      let calculatedTaxAmount = 0;

      for (let item of items) {
        const product = await this.db.get(
          "SELECT id, stock_quantity, name, price as unit_price FROM products WHERE id = ? AND user_id = ?",
          [item.product_id, userId]
        );

        if (!product) {
          throw new Error(
            `Product ID ${item.product_id} not found or does not belong to you`
          );
        }

        // For sales with completed payment, check stock immediately
        if (
          type === "sale" &&
          payment_status === "completed" &&
          product.stock_quantity < item.quantity
        ) {
          throw new Error(
            `Insufficient stock for ${product.name}. Available: ${product.stock_quantity}, Requested: ${item.quantity}`
          );
        }

        // Calculate line item totals
        const itemSubtotal = item.quantity * item.unit_price;
        const itemDiscount = item.discount_amount || 0;
        const itemTaxRate = item.tax_rate || tax_rate || 0;
        const itemTaxAmount =
          ((itemSubtotal - itemDiscount) * itemTaxRate) / 100;

        calculatedSubtotal += itemSubtotal;
        calculatedTaxAmount += itemTaxAmount;
      }

      // Calculate transaction totals
      const totalTaxAmount = calculatedTaxAmount;
      const totalAmount =
        calculatedSubtotal + totalTaxAmount + shipping_cost - discount_amount;
      const amountDue = totalAmount;

      // Generate unique transaction ID
      let transaction_id;
      let attempts = 0;
      do {
        transaction_id = this.generateTransactionId();
        const existing = await this.db.get(
          "SELECT id FROM transactions WHERE transaction_id = ?",
          [transaction_id]
        );
        attempts++;
        if (!existing) break;
      } while (attempts < 10);

      if (attempts >= 10) {
        throw new Error("Failed to generate unique transaction ID");
      }

      // Create transaction header
      const result = await this.db.run(
        `INSERT INTO transactions 
         (user_id, transaction_id, type, transaction_date, supplier_id,
          customer_name, customer_email, customer_phone, subtotal, tax_rate,
          tax_amount, discount_amount, shipping_cost, total_amount,
          payment_method, payment_status, amount_paid, amount_due,
          notes, reference_number, invoice_number)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          transaction_id,
          type,
          transaction_date,
          supplier_id,
          customer_name,
          customer_email,
          customer_phone,
          calculatedSubtotal,
          tax_rate,
          totalTaxAmount,
          discount_amount,
          shipping_cost,
          totalAmount,
          payment_method,
          payment_status,
          payment_status === "completed" ? totalAmount : 0, // Set amount_paid if completed
          payment_status === "completed" ? 0 : amountDue, // Set amount_due based on status
          notes,
          reference_number,
          invoice_number,
        ]
      );

      const newTransactionId = result.lastID;

      // Create transaction items
      for (let item of items) {
        const itemSubtotal = item.quantity * item.unit_price;
        const itemDiscount = item.discount_amount || 0;
        const itemTaxRate = item.tax_rate || tax_rate || 0;
        const itemTaxAmount =
          ((itemSubtotal - itemDiscount) * itemTaxRate) / 100;
        const lineTotal = itemSubtotal - itemDiscount + itemTaxAmount;

        await this.db.run(
          `INSERT INTO transaction_items
           (transaction_id, product_id, quantity, unit_price, discount_amount,
            tax_rate, tax_amount, line_total, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            newTransactionId,
            item.product_id,
            item.quantity,
            item.unit_price,
            itemDiscount,
            itemTaxRate,
            itemTaxAmount,
            lineTotal,
            item.notes || null,
          ]
        );
      }

      // MODIFIED: Only update stock if payment_status is "completed"
      // For purchases, always update stock (inventory received)
      // For sales, only update stock when payment is completed
      if (payment_status === "completed" || type === "purchase") {
        await this.updateProductStock(userId, items, type, "add");
      }

      await this.db.run("COMMIT");

      return await this.findById(newTransactionId, userId);
    } catch (error) {
      await this.db.run("ROLLBACK");
      throw error;
    }
  }

  // Update transaction header (payment status, customer info, etc.)
  async update(id, userId, updateData) {
    const allowedFields = [
      "payment_status",
      "amount_paid",
      "notes",
      "reference_number",
      "invoice_number",
      "customer_name",
      "customer_email",
      "customer_phone",
    ];

    await this.db.run("BEGIN TRANSACTION");

    try {
      // Get current transaction state
      const currentTransaction = await this.findById(id, userId);
      if (!currentTransaction) {
        throw new Error("Transaction not found");
      }

      const updates = [];
      const values = [];

      Object.keys(updateData).forEach((key) => {
        if (allowedFields.includes(key)) {
          updates.push(`${key} = ?`);
          values.push(updateData[key]);
        }
      });

      if (updates.length === 0) {
        throw new Error("No valid fields to update");
      }

      // Handle payment status change to "completed"
      if (
        updateData.payment_status === "completed" &&
        currentTransaction.payment_status !== "completed"
      ) {
        // Check stock availability for sales before updating status
        if (currentTransaction.type === "sale") {
          for (let item of currentTransaction.items) {
            const product = await this.db.get(
              "SELECT id, stock_quantity, name FROM products WHERE id = ? AND user_id = ?",
              [item.product_id, userId]
            );

            if (!product) {
              throw new Error(`Product ${item.product_name} no longer exists`);
            }

            if (product.stock_quantity < item.quantity) {
              throw new Error(
                `Insufficient stock for ${product.name}. Available: ${product.stock_quantity}, Required: ${item.quantity}`
              );
            }
          }
        }

        // Update stock when payment becomes completed
        // For purchases, stock was already updated during creation
        // For sales, update stock now
        if (currentTransaction.type === "sale") {
          await this.updateProductStock(
            userId,
            currentTransaction.items,
            currentTransaction.type,
            "add"
          );
        }

        // Auto-set amount_paid to total_amount when status becomes completed
        if (updateData.amount_paid === undefined) {
          updates.push("amount_paid = ?");
          values.push(currentTransaction.total_amount);
        }
        updates.push("amount_due = ?");
        values.push(0);
      }

      // Handle payment status change FROM "completed" to something else
      if (
        currentTransaction.payment_status === "completed" &&
        updateData.payment_status &&
        updateData.payment_status !== "completed"
      ) {
        // Reverse stock changes for sales only (purchases keep their stock)
        if (currentTransaction.type === "sale") {
          await this.updateProductStock(
            userId,
            currentTransaction.items,
            currentTransaction.type,
            "reverse"
          );
        }
      }

      // If amount_paid is being updated, recalculate amount_due
      if (updateData.amount_paid !== undefined) {
        const newAmountDue =
          currentTransaction.total_amount - updateData.amount_paid;
        updates.push("amount_due = ?");
        values.push(newAmountDue);
      }

      updates.push("updated_at = CURRENT_TIMESTAMP");
      values.push(id, userId);

      const result = await this.db.run(
        `UPDATE transactions SET ${updates.join(", ")} 
         WHERE id = ? AND user_id = ?`,
        values
      );

      if (result.changes === 0) {
        throw new Error("Transaction not found or does not belong to you");
      }

      await this.db.run("COMMIT");

      return await this.findById(id, userId);
    } catch (error) {
      await this.db.run("ROLLBACK");
      throw error;
    }
  }

  // Delete transaction with stock reversal (USER-SPECIFIC)
  async delete(id, userId) {
    await this.db.run("BEGIN TRANSACTION");

    try {
      const transaction = await this.findById(id, userId);

      if (!transaction) {
        throw new Error("Transaction not found or does not belong to you");
      }

      // Only reverse stock if payment was completed (or if it's a purchase)
      if (
        transaction.payment_status === "completed" ||
        transaction.type === "purchase"
      ) {
        for (let item of transaction.items) {
          const product = await this.db.get(
            "SELECT id, stock_quantity FROM products WHERE id = ? AND user_id = ?",
            [item.product_id, userId]
          );

          if (!product) {
            throw new Error(
              `Cannot delete transaction: Product ${item.product_name} no longer exists`
            );
          }

          const stockReversal =
            transaction.type === "sale" ? item.quantity : -item.quantity;

          // Check if reversing would result in negative stock
          if (
            transaction.type === "purchase" &&
            product.stock_quantity < item.quantity
          ) {
            throw new Error(
              `Cannot delete transaction: Would result in negative stock for ${item.product_name}. Current: ${product.stock_quantity}, Transaction: ${item.quantity}`
            );
          }

          await this.db.run(
            "UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ? AND user_id = ?",
            [stockReversal, item.product_id, userId]
          );
        }
      }

      await this.db.run(
        "DELETE FROM transaction_items WHERE transaction_id = ?",
        [id]
      );

      const deleteResult = await this.db.run(
        "DELETE FROM transactions WHERE id = ? AND user_id = ?",
        [id, userId]
      );

      if (deleteResult.changes === 0) {
        throw new Error("Transaction not found");
      }

      await this.db.run("COMMIT");

      return {
        deleted_transaction: transaction,
        message: "Transaction and all items deleted successfully",
      };
    } catch (error) {
      await this.db.run("ROLLBACK");
      throw error;
    }
  }

  // Get transactions by supplier
  async findBySupplier(supplierId, userId) {
    const transactions = await this.db.all(
      `SELECT t.*, s.company_name as supplier_name,
              COUNT(ti.id) as item_count
       FROM transactions t
       INNER JOIN suppliers s ON t.supplier_id = s.id
       LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
       WHERE t.supplier_id = ? AND t.user_id = ? AND t.type = 'purchase'
       GROUP BY t.id
       ORDER BY t.transaction_date DESC`,
      [supplierId, userId]
    );

    for (let transaction of transactions) {
      transaction.items = await this.getTransactionItems(transaction.id);
    }

    return transactions;
  }

  // Enhanced sales report
  async getSalesReport(startDate, endDate, userId) {
    return await this.db.all(
      `SELECT 
         p.name as product_name,
         p.sku,
         p.category,
         COUNT(ti.id) as transaction_count,
         SUM(ti.quantity) as total_sold,
         SUM(ti.quantity * ti.unit_price) as gross_sales,
         SUM(ti.discount_amount) as total_discounts,
         SUM(ti.tax_amount) as total_tax,
         SUM(ti.line_total) as net_sales
       FROM transaction_items ti
       INNER JOIN transactions t ON ti.transaction_id = t.id
       INNER JOIN products p ON ti.product_id = p.id
       WHERE t.type = 'sale' 
         AND t.transaction_date BETWEEN ? AND ?
         AND t.user_id = ?
       GROUP BY ti.product_id, p.name, p.sku, p.category
       ORDER BY net_sales DESC`,
      [startDate, endDate, userId]
    );
  }

  // Purchase report by supplier
  async getPurchaseReport(startDate, endDate, userId) {
    return await this.db.all(
      `SELECT 
         s.company_name as supplier_name,
         s.id as supplier_id,
         p.name as product_name,
         p.sku,
         COUNT(ti.id) as purchase_count,
         SUM(ti.quantity) as total_purchased,
         SUM(ti.quantity * ti.unit_price) as gross_cost,
         SUM(ti.discount_amount) as total_discounts,
         SUM(ti.tax_amount) as total_tax,
         SUM(ti.line_total) as net_cost
       FROM transaction_items ti
       INNER JOIN transactions t ON ti.transaction_id = t.id
       INNER JOIN products p ON ti.product_id = p.id
       INNER JOIN suppliers s ON t.supplier_id = s.id
       WHERE t.type = 'purchase' 
         AND t.transaction_date BETWEEN ? AND ?
         AND t.user_id = ?
       GROUP BY s.id, s.company_name, ti.product_id, p.name, p.sku
       ORDER BY net_cost DESC`,
      [startDate, endDate, userId]
    );
  }

  // Financial summary
  async getFinancialSummary(startDate, endDate, userId) {
    const sales = await this.db.get(
      `SELECT 
         COUNT(DISTINCT t.id) as total_invoices,
         COUNT(ti.id) as total_items,
         SUM(ti.quantity) as total_units_sold,
         SUM(t.subtotal) as gross_sales,
         SUM(t.discount_amount) as transaction_discounts,
         SUM(ti.discount_amount) as item_discounts,
         SUM(t.tax_amount) as sales_tax,
         SUM(t.shipping_cost) as shipping_revenue,
         SUM(t.total_amount) as total_revenue,
         SUM(t.amount_paid) as total_collected,
         SUM(t.amount_due) as total_outstanding
       FROM transactions t
       LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
       WHERE t.type = 'sale' 
         AND t.transaction_date BETWEEN ? AND ?
         AND t.user_id = ?`,
      [startDate, endDate, userId]
    );

    const purchases = await this.db.get(
      `SELECT 
         COUNT(DISTINCT t.id) as total_orders,
         COUNT(ti.id) as total_items,
         SUM(ti.quantity) as total_units_purchased,
         SUM(t.subtotal) as gross_purchases,
         SUM(t.discount_amount) as transaction_discounts,
         SUM(ti.discount_amount) as item_discounts,
         SUM(t.tax_amount) as purchase_tax,
         SUM(t.total_amount) as total_cost
       FROM transactions t
       LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
       WHERE t.type = 'purchase' 
         AND t.transaction_date BETWEEN ? AND ?
         AND t.user_id = ?`,
      [startDate, endDate, userId]
    );

    return {
      period: { start_date: startDate, end_date: endDate },
      sales: sales || {},
      purchases: purchases || {},
      net_profit: (sales?.total_revenue || 0) - (purchases?.total_cost || 0),
    };
  }

  // Additional helper methods
  async findByProductId(productId, userId) {
    const items = await this.db.all(
      `SELECT 
         ti.*,
         t.transaction_id,
         t.type,
         t.transaction_date,
         t.payment_status,
         p.name as product_name,
         p.sku as product_sku
       FROM transaction_items ti
       INNER JOIN transactions t ON ti.transaction_id = t.id
       INNER JOIN products p ON ti.product_id = p.id
       WHERE ti.product_id = ? AND t.user_id = ?
       ORDER BY t.transaction_date DESC`,
      [productId, userId]
    );

    return items;
  }

  async findByDateRange(startDate, endDate, userId) {
    const transactions = await this.db.all(
      `SELECT t.*, s.company_name as supplier_name,
              COUNT(ti.id) as item_count
       FROM transactions t
       LEFT JOIN suppliers s ON t.supplier_id = s.id
       LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
       WHERE t.transaction_date BETWEEN ? AND ? AND t.user_id = ?
       GROUP BY t.id
       ORDER BY t.transaction_date DESC`,
      [startDate, endDate, userId]
    );

    for (let transaction of transactions) {
      transaction.items = await this.getTransactionItems(transaction.id);
    }

    return transactions;
  }

  async findByPaymentStatus(status, userId) {
    const transactions = await this.db.all(
      `SELECT t.*, s.company_name as supplier_name,
              COUNT(ti.id) as item_count
       FROM transactions t
       LEFT JOIN suppliers s ON t.supplier_id = s.id
       LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
       WHERE t.payment_status = ? AND t.user_id = ?
       GROUP BY t.id
       ORDER BY t.transaction_date DESC`,
      [status, userId]
    );

    for (let transaction of transactions) {
      transaction.items = await this.getTransactionItems(transaction.id);
    }

    return transactions;
  }
}

module.exports = Transaction;
