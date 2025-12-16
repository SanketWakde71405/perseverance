import { authenticatedFetch, handleApiError } from "../utils/api";

class TransactionService {
  /**
   * Get all transactions with optional filters
   * @param {Object} filters - Filter options (type, payment_status, start_date, end_date)
   * @returns {Promise<Object>} Transactions data
   */
  async getTransactions(filters = {}) {
    try {
      const params = new URLSearchParams();

      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      const response = await authenticatedFetch(
        `/transactions?${params.toString()}`
      );
      return handleApiError(response);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      throw error;
    }
  }

  /**
   * Get a single transaction by ID (includes all items)
   * @param {number} id - Transaction ID
   * @returns {Promise<Object>} Transaction data with items
   */
  async getTransactionById(id) {
    try {
      const response = await authenticatedFetch(`/transactions/${id}`);
      return handleApiError(response);
    } catch (error) {
      console.error(`Error fetching transaction ${id}:`, error);
      throw error;
    }
  }

  /**
   * Create a new transaction with multiple items
   * @param {Object} transactionData - Transaction information
   * @param {string} transactionData.type - 'sale' or 'purchase'
   * @param {string} transactionData.transaction_date - ISO date string
   * @param {number} transactionData.supplier_id - Supplier ID (required for purchases)
   * @param {string} transactionData.customer_name - Customer name (for sales)
   * @param {string} transactionData.customer_email - Customer email (for sales)
   * @param {string} transactionData.customer_phone - Customer phone (for sales)
   * @param {string} transactionData.payment_method - Payment method (required for sales)
   * @param {string} transactionData.payment_status - 'pending', 'completed', 'failed', 'refunded', 'partial'
   * @param {number} transactionData.tax_rate - Overall tax rate percentage
   * @param {number} transactionData.discount_amount - Overall discount amount
   * @param {number} transactionData.shipping_cost - Shipping/delivery cost
   * @param {string} transactionData.notes - Transaction notes
   * @param {string} transactionData.reference_number - Reference/PO number
   * @param {string} transactionData.invoice_number - Invoice number
   * @param {Array} transactionData.items - Array of transaction items
   * @param {number} transactionData.items[].product_id - Product ID
   * @param {number} transactionData.items[].quantity - Quantity
   * @param {number} transactionData.items[].unit_price - Unit price
   * @param {number} transactionData.items[].discount_amount - Item discount
   * @param {number} transactionData.items[].tax_rate - Item tax rate
   * @param {string} transactionData.items[].notes - Item notes
   * @returns {Promise<Object>} Created transaction data
   */
  async createTransaction(transactionData) {
    try {
      // Validate items array
      if (!transactionData.items || transactionData.items.length === 0) {
        throw new Error("Transaction must have at least one item");
      }

      // Prepare the payload
      const payload = {
        type: transactionData.type,
        transaction_date: transactionData.transaction_date,

        // Supplier info (for purchases)
        ...(transactionData.supplier_id && {
          supplier_id: parseInt(transactionData.supplier_id),
        }),

        // Customer info (for sales)
        ...(transactionData.customer_name && {
          customer_name: transactionData.customer_name,
        }),
        ...(transactionData.customer_email && {
          customer_email: transactionData.customer_email,
        }),
        ...(transactionData.customer_phone && {
          customer_phone: transactionData.customer_phone,
        }),

        // Payment info
        ...(transactionData.payment_method && {
          payment_method: transactionData.payment_method,
        }),
        payment_status: transactionData.payment_status || "pending",

        // Financial fields
        tax_rate: parseFloat(transactionData.tax_rate || 0),
        discount_amount: parseFloat(transactionData.discount_amount || 0),
        shipping_cost: parseFloat(transactionData.shipping_cost || 0),

        // Additional info
        ...(transactionData.notes && { notes: transactionData.notes }),
        ...(transactionData.reference_number && {
          reference_number: transactionData.reference_number,
        }),
        ...(transactionData.invoice_number && {
          invoice_number: transactionData.invoice_number,
        }),

        // Items array
        items: transactionData.items.map((item) => ({
          product_id: parseInt(item.product_id),
          quantity: parseInt(item.quantity),
          unit_price: parseFloat(item.unit_price),
          discount_amount: parseFloat(item.discount_amount || 0),
          tax_rate: parseFloat(item.tax_rate || transactionData.tax_rate || 0),
          ...(item.notes && { notes: item.notes }),
        })),
      };

      const response = await authenticatedFetch("/transactions", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      return handleApiError(response);
    } catch (error) {
      console.error("Error creating transaction:", error);
      throw error;
    }
  }

  /**
   * Update a transaction (header only - payment status, customer info, etc.)
   * @param {number} id - Transaction ID
   * @param {Object} updateData - Updated transaction information
   * @returns {Promise<Object>} Updated transaction data
   */
  async updateTransaction(id, updateData) {
    try {
      const payload = {};

      // Helper function to check if a value is valid (not undefined, null, or empty string)
      const isValidValue = (value) => {
        return value !== undefined && value !== null && value !== "";
      };

      // Only include fields that have valid values
      if (updateData.payment_status !== undefined) {
        payload.payment_status = updateData.payment_status;
      }

      if (updateData.amount_paid !== undefined) {
        payload.amount_paid = parseFloat(updateData.amount_paid);
      }

      if (isValidValue(updateData.notes)) {
        payload.notes = updateData.notes;
      }

      if (isValidValue(updateData.reference_number)) {
        payload.reference_number = updateData.reference_number;
      }

      if (isValidValue(updateData.invoice_number)) {
        payload.invoice_number = updateData.invoice_number;
      }

      if (isValidValue(updateData.customer_name)) {
        payload.customer_name = updateData.customer_name;
      }

      if (isValidValue(updateData.customer_email)) {
        payload.customer_email = updateData.customer_email;
      }

      if (isValidValue(updateData.customer_phone)) {
        payload.customer_phone = updateData.customer_phone;
      }

      console.log("Service sending payload:", payload); // Debug log

      const response = await authenticatedFetch(`/transactions/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      return handleApiError(response);
    } catch (error) {
      console.error(`Error updating transaction ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete a transaction (reverses stock for all items)
   * @param {number} id - Transaction ID
   * @returns {Promise<Object>} Deletion confirmation
   */
  async deleteTransaction(id) {
    try {
      const response = await authenticatedFetch(`/transactions/${id}`, {
        method: "DELETE",
      });
      return handleApiError(response);
    } catch (error) {
      console.error(`Error deleting transaction ${id}:`, error);
      throw error;
    }
  }

  /**
   * Get transactions by product ID
   * @param {number} productId - Product ID
   * @returns {Promise<Object>} Transaction items for the product
   */
  async getTransactionsByProduct(productId) {
    try {
      const response = await authenticatedFetch(
        `/transactions/product/${productId}`
      );
      return handleApiError(response);
    } catch (error) {
      console.error(
        `Error fetching transactions for product ${productId}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Get transactions by supplier ID
   * @param {number} supplierId - Supplier ID
   * @returns {Promise<Object>} Transactions from the supplier
   */
  async getTransactionsBySupplier(supplierId) {
    try {
      const response = await authenticatedFetch(
        `/transactions/supplier/${supplierId}`
      );
      return handleApiError(response);
    } catch (error) {
      console.error(
        `Error fetching transactions for supplier ${supplierId}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Get transactions by payment status
   * @param {string} status - Payment status ('pending', 'completed', 'failed', 'refunded', 'partial')
   * @returns {Promise<Object>} Transactions with the specified status
   */
  async getTransactionsByPaymentStatus(status) {
    try {
      const response = await authenticatedFetch(
        `/transactions/payment-status/${status}`
      );
      return handleApiError(response);
    } catch (error) {
      console.error(
        `Error fetching transactions by payment status ${status}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Get transactions by date range
   * @param {string} startDate - Start date (ISO format)
   * @param {string} endDate - End date (ISO format)
   * @returns {Promise<Object>} Transactions within the date range
   */
  async getTransactionsByDateRange(startDate, endDate) {
    try {
      const params = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
      });

      const response = await authenticatedFetch(
        `/transactions/date-range?${params.toString()}`
      );
      return handleApiError(response);
    } catch (error) {
      console.error("Error fetching transactions by date range:", error);
      throw error;
    }
  }

  /**
   * Get sales report
   * @param {string} startDate - Start date (ISO format, optional)
   * @param {string} endDate - End date (ISO format, optional)
   * @returns {Promise<Object>} Sales report data
   */
  async getSalesReport(startDate = null, endDate = null) {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("start_date", startDate);
      if (endDate) params.append("end_date", endDate);

      const response = await authenticatedFetch(
        `/transactions/reports/sales?${params.toString()}`
      );
      return handleApiError(response);
    } catch (error) {
      console.error("Error fetching sales report:", error);
      throw error;
    }
  }

  /**
   * Get purchase report
   * @param {string} startDate - Start date (ISO format, optional)
   * @param {string} endDate - End date (ISO format, optional)
   * @returns {Promise<Object>} Purchase report data
   */
  async getPurchaseReport(startDate = null, endDate = null) {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("start_date", startDate);
      if (endDate) params.append("end_date", endDate);

      const response = await authenticatedFetch(
        `/transactions/reports/purchases?${params.toString()}`
      );
      return handleApiError(response);
    } catch (error) {
      console.error("Error fetching purchase report:", error);
      throw error;
    }
  }

  /**
   * Get financial summary
   * @param {string} startDate - Start date (ISO format, optional)
   * @param {string} endDate - End date (ISO format, optional)
   * @returns {Promise<Object>} Financial summary with sales, purchases, and profit
   */
  async getFinancialSummary(startDate = null, endDate = null) {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("start_date", startDate);
      if (endDate) params.append("end_date", endDate);

      const response = await authenticatedFetch(
        `/transactions/reports/financial?${params.toString()}`
      );
      return handleApiError(response);
    } catch (error) {
      console.error("Error fetching financial summary:", error);
      throw error;
    }
  }

  /**
   * Helper: Calculate transaction totals (client-side)
   * @param {Array} items - Array of transaction items
   * @param {number} transactionDiscount - Overall discount
   * @param {number} shippingCost - Shipping cost
   * @returns {Object} Calculated totals
   */
  calculateTransactionTotals(items, transactionDiscount = 0, shippingCost = 0) {
    let subtotal = 0;
    let totalTax = 0;
    let totalItemDiscounts = 0;

    items.forEach((item) => {
      const itemSubtotal = item.quantity * item.unit_price;
      const itemDiscount = item.discount_amount || 0;
      const itemTaxRate = item.tax_rate || 0;
      const itemTaxAmount = ((itemSubtotal - itemDiscount) * itemTaxRate) / 100;

      subtotal += itemSubtotal;
      totalItemDiscounts += itemDiscount;
      totalTax += itemTaxAmount;
    });

    const totalAmount =
      subtotal -
      totalItemDiscounts +
      totalTax +
      shippingCost -
      transactionDiscount;

    return {
      subtotal: subtotal.toFixed(2),
      totalItemDiscounts: totalItemDiscounts.toFixed(2),
      totalTax: totalTax.toFixed(2),
      transactionDiscount: transactionDiscount.toFixed(2),
      shippingCost: shippingCost.toFixed(2),
      totalAmount: totalAmount.toFixed(2),
    };
  }

  /**
   * Helper: Validate transaction data before submission
   * @param {Object} transactionData - Transaction data to validate
   * @returns {Object} Validation result { valid: boolean, errors: Array }
   */
  validateTransactionData(transactionData) {
    const errors = [];

    // Check required fields
    if (!transactionData.type) {
      errors.push("Transaction type is required");
    }

    if (!["sale", "purchase"].includes(transactionData.type)) {
      errors.push("Transaction type must be 'sale' or 'purchase'");
    }

    if (!transactionData.transaction_date) {
      errors.push("Transaction date is required");
    }

    // Check type-specific requirements
    if (transactionData.type === "purchase" && !transactionData.supplier_id) {
      errors.push("Supplier is required for purchase transactions");
    }

    if (transactionData.type === "sale" && !transactionData.payment_method) {
      errors.push("Payment method is required for sale transactions");
    }

    // Check items
    if (!transactionData.items || !Array.isArray(transactionData.items)) {
      errors.push("Items array is required");
    } else if (transactionData.items.length === 0) {
      errors.push("At least one item is required");
    } else {
      // Validate each item
      transactionData.items.forEach((item, index) => {
        if (!item.product_id) {
          errors.push(`Item ${index + 1}: Product ID is required`);
        }
        if (!item.quantity || item.quantity <= 0) {
          errors.push(`Item ${index + 1}: Valid quantity is required`);
        }
        if (item.unit_price === undefined || item.unit_price < 0) {
          errors.push(`Item ${index + 1}: Valid unit price is required`);
        }
      });
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Helper: Format transaction for display
   * @param {Object} transaction - Transaction object
   * @returns {Object} Formatted transaction
   */
  formatTransactionForDisplay(transaction) {
    return {
      ...transaction,
      transaction_date: new Date(
        transaction.transaction_date
      ).toLocaleDateString(),
      subtotal: `₹${parseFloat(transaction.subtotal || 0).toFixed(2)}`,
      tax_amount: `₹${parseFloat(transaction.tax_amount || 0).toFixed(2)}`,
      discount_amount: `₹${parseFloat(transaction.discount_amount || 0).toFixed(2)}`,
      shipping_cost: `₹${parseFloat(transaction.shipping_cost || 0).toFixed(2)}`,
      total_amount: `₹${parseFloat(transaction.total_amount || 0).toFixed(2)}`,
      amount_paid: `₹${parseFloat(transaction.amount_paid || 0).toFixed(2)}`,
      amount_due: `₹${parseFloat(transaction.amount_due || 0).toFixed(2)}`,
      items: transaction.items?.map((item) => ({
        ...item,
        unit_price: `₹${parseFloat(item.unit_price || 0).toFixed(2)}`,
        discount_amount: `₹${parseFloat(item.discount_amount || 0).toFixed(2)}`,
        tax_amount: `₹${parseFloat(item.tax_amount || 0).toFixed(2)}`,
        line_total: `₹${parseFloat(item.line_total || 0).toFixed(2)}`,
      })),
    };
  }
}

export default new TransactionService();
