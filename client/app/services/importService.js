// services/importService.js
import { API_BASE_URL } from "~/utils/api";

class ImportService {
  // Get auth token from localStorage
  static getAuthToken() {
    return localStorage.getItem("authToken");
  }

  // Import products from CSV file
  static async importProducts(file) {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_BASE_URL}/import/products`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to import products");
      }

      return data;
    } catch (error) {
      console.error("Import products error:", error);
      throw error;
    }
  }

  // Import suppliers from CSV file
  static async importSuppliers(file) {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_BASE_URL}/import/suppliers`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to import suppliers");
      }

      return data;
    } catch (error) {
      console.error("Import suppliers error:", error);
      throw error;
    }
  }

  // Import transactions from CSV file
  static async importTransactions(file) {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_BASE_URL}/import/transactions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        const err = new Error(data.error || "Failed to import transactions");
        err.responseData = data; // attach the backend error details
        throw err;
      }

      return data;
    } catch (error) {
      console.error("Import transactions error:", error);
      throw error;
    }
  }

  // Download product CSV template
  static downloadProductTemplate() {
    const token = this.getAuthToken();
    const url = `${API_BASE_URL}/import/template/products`;

    // Open in new tab to trigger download
    window.open(url, "_blank");
  }

  // Download supplier CSV template
  static downloadSupplierTemplate() {
    const token = this.getAuthToken();
    const url = `${API_BASE_URL}/import/template/suppliers`;

    // Open in new tab to trigger download
    window.open(url, "_blank");
  }

  // Download transaction CSV template
  static downloadTransactionTemplate() {
    const token = this.getAuthToken();
    const url = `${API_BASE_URL}/import/template/transactions`;

    // Open in new tab to trigger download
    window.open(url, "_blank");
  }
}

export default ImportService;
