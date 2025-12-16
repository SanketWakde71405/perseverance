import { authenticatedFetch, handleApiError } from "../utils/api";

class SupplierService {
  /**
   * Get all suppliers
   * @returns {Promise<Object>} Suppliers data
   */
  async getSuppliers() {
    try {
      const response = await authenticatedFetch("/suppliers");
      return handleApiError(response);
    } catch (error) {
      console.error("Error fetching suppliers:", error);
      throw error;
    }
  }

  /**
   * Get a single supplier by ID
   * @param {number} id - Supplier ID
   * @returns {Promise<Object>} Supplier data
   */
  async getSupplierById(id) {
    try {
      const response = await authenticatedFetch(`/suppliers/${id}`);
      return handleApiError(response);
    } catch (error) {
      console.error(`Error fetching supplier ${id}:`, error);
      throw error;
    }
  }

  /**
   * Get products associated with a supplier
   * @param {number} id - Supplier ID
   * @returns {Promise<Object>} Associated products
   */
  async getSupplierProducts(id) {
    try {
      const response = await authenticatedFetch(`/suppliers/${id}/products`);
      return handleApiError(response);
    } catch (error) {
      console.error(`Error fetching products for supplier ${id}:`, error);
      throw error;
    }
  }

  /**
   * Create a new supplier
   * @param {Object} supplierData - Supplier information
   * @returns {Promise<Object>} Created supplier data
   */
  async createSupplier(supplierData) {
    try {
      const response = await authenticatedFetch("/suppliers", {
        method: "POST",
        body: JSON.stringify(supplierData),
      });
      return handleApiError(response);
    } catch (error) {
      console.error("Error creating supplier:", error);
      throw error;
    }
  }

  /**
   * Update supplier details only (not products)
   * @param {number} id - Supplier ID
   * @param {Object} supplierData - Updated supplier information
   * @returns {Promise<Object>} Updated supplier data
   */
  async updateSupplierDetails(id, supplierData) {
    try {
      const response = await authenticatedFetch(`/suppliers/${id}/details`, {
        method: "PATCH",
        body: JSON.stringify(supplierData),
      });
      return handleApiError(response);
    } catch (error) {
      console.error(`Error updating supplier details ${id}:`, error);
      throw error;
    }
  }

  /**
   * Update supplier products only
   * @param {number} id - Supplier ID
   * @param {Array<number>} productIds - Array of product IDs
   * @returns {Promise<Object>} Updated supplier data
   */
  async updateSupplierProducts(id, productIds) {
    try {
      const response = await authenticatedFetch(`/suppliers/${id}/products`, {
        method: "PUT",
        body: JSON.stringify({ product_ids: productIds }),
      });
      return handleApiError(response);
    } catch (error) {
      console.error(`Error updating supplier products ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete a supplier
   * @param {number} id - Supplier ID
   * @returns {Promise<Object>} Deletion confirmation
   */
  async deleteSupplier(id) {
    try {
      const response = await authenticatedFetch(`/suppliers/${id}`, {
        method: "DELETE",
      });
      return handleApiError(response);
    } catch (error) {
      console.error(`Error deleting supplier ${id}:`, error);
      throw error;
    }
  }
}

export default new SupplierService();
