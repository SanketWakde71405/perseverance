import { authenticatedFetch, handleApiError } from "../utils/api";

class ProductService {
  /**
   * Get all products with optional filters
   * @param {Object} filters - Filter options (category, status, search, page, limit)
   * @returns {Promise<Object>} Products data
   */
  async getProducts(filters = {}) {
    try {
      const params = new URLSearchParams();

      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      const response = await authenticatedFetch(
        `/products?${params.toString()}`
      );
      return handleApiError(response);
    } catch (error) {
      console.error("Error fetching products:", error);
      throw error;
    }
  }

  /**
   * Get a single product by ID
   * @param {number} id - Product ID
   * @returns {Promise<Object>} Product data
   */
  async getProductById(id) {
    try {
      const response = await authenticatedFetch(`/products/${id}`);
      return handleApiError(response);
    } catch (error) {
      console.error(`Error fetching product ${id}:`, error);
      throw error;
    }
  }

  /**
   * Create a new product
   * @param {Object} productData - Product information
   * @returns {Promise<Object>} Created product data
   */
  async createProduct(productData) {
    try {
      const response = await authenticatedFetch("/products", {
        method: "POST",
        body: JSON.stringify({
          name: productData.name,
          sku: productData.sku,
          category: productData.category,
          price: parseFloat(productData.price),
          stock_quantity: parseInt(productData.stockQuantity),
          reorder_point: parseInt(productData.reorderPoint),
          description: productData.description || "",
          image_url: productData.image || "",
        }),
      });
      return handleApiError(response);
    } catch (error) {
      console.error("Error creating product:", error);
      throw error;
    }
  }

  /**
   * Update an existing product
   * @param {number} id - Product ID
   * @param {Object} productData - Updated product information
   * @returns {Promise<Object>} Updated product data
   */
  async updateProduct(id, productData) {
    try {
      const response = await authenticatedFetch(`/products/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: productData.name,
          sku: productData.sku,
          category: productData.category,
          price: parseFloat(productData.price),
          stock_quantity: parseInt(productData.stockQuantity),
          reorder_point: parseInt(productData.reorderPoint),
          description: productData.description || "",
          image_url: productData.image || "",
        }),
      });
      return handleApiError(response);
    } catch (error) {
      console.error(`Error updating product ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete a product
   * @param {number} id - Product ID
   * @returns {Promise<Object>} Deletion confirmation
   */
  async deleteProduct(id) {
    try {
      const response = await authenticatedFetch(`/products/${id}`, {
        method: "DELETE",
      });
      return handleApiError(response);
    } catch (error) {
      console.error(`Error deleting product ${id}:`, error);
      throw error;
    }
  }

}

export default new ProductService();
