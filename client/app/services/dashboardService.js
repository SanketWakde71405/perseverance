import { authenticatedFetch, handleApiError } from "../utils/api";

class DashboardService {
  /**
   * Get dashboard statistics
   * @returns {Promise<Object>} Dashboard stats
   */
  async getDashboardStats() {
    try {
      const [productsRes, suppliersRes, transactionsRes] = await Promise.all([
        authenticatedFetch("/products"),
        authenticatedFetch("/suppliers"),
        authenticatedFetch("/transactions"),
      ]);

      const products = await handleApiError(productsRes);
      const suppliers = await handleApiError(suppliersRes);
      const transactions = await handleApiError(transactionsRes);

      return {
        products: products.data || [],
        suppliers: suppliers.data || [],
        transactions: transactions.data || [],
      };
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      throw error;
    }
  }

  /**
   * Get low stock products
   * @returns {Promise<Array>} Low stock products
   */
  async getLowStockProducts() {
    try {
      const response = await authenticatedFetch("/products?status=Low Stock");
      const data = await handleApiError(response);
      return data.data || [];
    } catch (error) {
      console.error("Error fetching low stock products:", error);
      throw error;
    }
  }

  /**
   * Get recent suppliers
   * @param {number} limit - Number of suppliers to fetch
   * @returns {Promise<Array>} Recent suppliers
   */
  async getRecentSuppliers(limit = 5) {
    try {
      const response = await authenticatedFetch(`/suppliers?limit=${limit}`);
      const data = await handleApiError(response);
      return data.data || [];
    } catch (error) {
      console.error("Error fetching recent suppliers:", error);
      throw error;
    }
  }

  /**
   * Get sales data for charts
   * @param {string} period - Time period (week, month, year)
   * @returns {Promise<Array>} Sales data
   */
  async getSalesData(period = "week") {
    try {
      const response = await authenticatedFetch(
        `/transactions/stats?period=${period}`
      );
      return handleApiError(response);
    } catch (error) {
      console.error("Error fetching sales data:", error);
      throw error;
    }
  }
}

export default new DashboardService();
