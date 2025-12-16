import React, { useState, useEffect } from "react";
import {
  Search,
  Plus,
  Trash2,
  AlertTriangle,
  X,
  Package,
  SquarePen,
  Loader2,
} from "lucide-react";

import Header from "~/components/header";
import BottomNavigation from "~/components/bottomNavigation";
import { ConfirmationModal, FormModal } from "~/components/modal";
import CustomDropdown from "~/components/dropdown";
import ProductService from "~/services/productService";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_STATUS,
  SUCCESS_MESSAGES,
  ERROR_MESSAGES,
  DEFAULT_IMAGES,
} from "~/utils/constant";

function ProductFormContent({
  formData,
  setFormData,
  submitting,
  categoryFormOptions,
}) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Product Name *
        </label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          SKU *
        </label>
        <input
          type="text"
          value={formData.sku}
          onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Category *
        </label>
        <CustomDropdown
          value={formData.category}
          onChange={(value) => setFormData({ ...formData, category: value })}
          options={categoryFormOptions}
          placeholder="Select a Category"
          className="w-full"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Stock Quantity *
        </label>
        <input
          type="number"
          min="0"
          value={formData.stockQuantity}
          onChange={(e) =>
            setFormData({ ...formData, stockQuantity: e.target.value })
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Reorder Point *
        </label>
        <input
          type="number"
          min="0"
          value={formData.reorderPoint}
          onChange={(e) =>
            setFormData({ ...formData, reorderPoint: e.target.value })
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Price (₹) *
        </label>
        <input
          type="number"
          step="0.01"
          min="0"
          value={formData.price}
          onChange={(e) => setFormData({ ...formData, price: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          value={formData.description}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          placeholder="Enter brief description of the product."
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none resize-none"
          disabled={submitting}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Product Image URL
        </label>
        <input
          type="url"
          value={formData.image}
          onChange={(e) => setFormData({ ...formData, image: e.target.value })}
          placeholder="https://example.com/image.jpg"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
          disabled={submitting}
        />
      </div>
    </div>
  );
}

const ProductManagement = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    category: "",
    stockQuantity: "",
    reorderPoint: "",
    price: "",
    description: "",
    image: "",
  });

  // Dropdown options using constants
  const categoryOptions = [
    { value: "", label: "All Categories" },
    ...PRODUCT_CATEGORIES.map((cat) => ({ value: cat, label: cat })),
  ];

  const statusOptions = [
    { value: "", label: "All Statuses" },
    { value: PRODUCT_STATUS.IN_STOCK, label: PRODUCT_STATUS.IN_STOCK },
    { value: PRODUCT_STATUS.LOW_STOCK, label: PRODUCT_STATUS.LOW_STOCK },
    { value: PRODUCT_STATUS.OUT_OF_STOCK, label: PRODUCT_STATUS.OUT_OF_STOCK },
  ];

  const categoryFormOptions = [
    { value: "", label: "Select a Category" },
    ...PRODUCT_CATEGORIES.map((cat) => ({ value: cat, label: cat })),
  ];

  // Load products from API using ProductService
  const loadProducts = async () => {
    try {
      setLoading(true);
      setError(null);

      const filters = {};
      if (categoryFilter) filters.category = categoryFilter;
      if (statusFilter) filters.status = statusFilter;
      if (searchTerm) filters.search = searchTerm;

      const response = await ProductService.getProducts(filters);

      if (!response || !response.data) {
        throw new Error("Invalid response format from server");
      }

      // Transform API response to match frontend format
      const transformedProducts = response.data.map((product) => ({
        id: product.id,
        name: product.name,
        sku: product.sku,
        category: product.category,
        price: parseFloat(product.price) || 0,
        stockQuantity: parseInt(product.stock_quantity) || 0,
        reorderPoint: parseInt(product.reorder_point) || 0,
        status: product.status || "Unknown",
        image: product.image_url || DEFAULT_IMAGES.PRODUCT,
        description: product.description || "",
      }));

      setProducts(transformedProducts);
    } catch (err) {
      console.error("Error loading products:", err);
      setError(`Failed to load products: ${err.message}`);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  // Load products on component mount and when filters change
  useEffect(() => {
    loadProducts();
  }, [categoryFilter, statusFilter, searchTerm]);

  // Auto-dismiss success messages after 3 seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const resetForm = () => {
    setFormData({
      name: "",
      sku: "",
      category: "",
      stockQuantity: "",
      reorderPoint: "",
      price: "",
      description: "",
      image: "",
    });
  };

  const handleAddProduct = () => {
    setShowAddModal(true);
    resetForm();
  };

  const handleEditProduct = (product) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      category: product.category,
      stockQuantity: product.stockQuantity.toString(),
      reorderPoint: product.reorderPoint.toString(),
      price: product.price.toString(),
      description: product.description,
      image: product.image,
    });
    setShowEditModal(true);
  };

  const handleDeleteProduct = (product) => {
    setSelectedProduct(product);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedProduct) return;

    try {
      setSubmitting(true);
      await ProductService.deleteProduct(selectedProduct.id);
      setSuccessMessage(SUCCESS_MESSAGES.PRODUCT_DELETED);
      await loadProducts();
      setShowDeleteModal(false);
      setSelectedProduct(null);
    } catch (err) {
      console.error("Error deleting product:", err);
      setError(err.message || ERROR_MESSAGES.SERVER_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  const saveProduct = async () => {
    try {
      setSubmitting(true);
      setError(null);

      // Validate required fields
      if (
        !formData.name ||
        !formData.sku ||
        !formData.category ||
        !formData.price ||
        !formData.stockQuantity ||
        !formData.reorderPoint
      ) {
        setError(ERROR_MESSAGES.REQUIRED_FIELDS);
        return;
      }

      if (showEditModal && selectedProduct) {
        // Update existing product
        await ProductService.updateProduct(selectedProduct.id, formData);
        setSuccessMessage(SUCCESS_MESSAGES.PRODUCT_UPDATED);
        setShowEditModal(false);
      } else {
        // Add new product
        await ProductService.createProduct(formData);
        setSuccessMessage(SUCCESS_MESSAGES.PRODUCT_ADDED);
        setShowAddModal(false);
      }

      await loadProducts();
      resetForm();
      setSelectedProduct(null);
    } catch (err) {
      console.error("Error saving product:", err);
      setError(err.message || ERROR_MESSAGES.SERVER_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case PRODUCT_STATUS.IN_STOCK:
        return "bg-green-100 text-green-800";
      case PRODUCT_STATUS.LOW_STOCK:
        return "bg-yellow-100 text-yellow-800";
      case PRODUCT_STATUS.OUT_OF_STOCK:
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
          <span className="text-gray-600">Loading products...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <Header />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Success Alert */}
        {successMessage && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-md">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg
                  className="h-5 w-5 text-green-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-green-800">{successMessage}</p>
              </div>
              <div className="ml-auto pl-3">
                <button
                  onClick={() => setSuccessMessage(null)}
                  className="text-green-400 hover:text-green-600"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
            <div className="flex">
              <AlertTriangle className="h-5 w-5 text-red-400" />
              <div className="ml-3">
                <p className="text-sm text-red-800">{error}</p>
              </div>
              <div className="ml-auto pl-3">
                <button
                  onClick={() => setError(null)}
                  className="text-red-400 hover:text-red-600"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
          <h1 className="text-2xl font-bold text-gray-900">
            Product Management
          </h1>
          <button
            onClick={handleAddProduct}
            className="bg-teal-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-teal-700 flex items-center justify-center space-x-2 w-full sm:w-auto"
          >
            <Plus size={16} />
            <span>Add New Product</span>
          </button>
        </div>

        {/* Search and Filters */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search Product by name, SKU, or description"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none"
              />
            </div>
            <div className="flex gap-4">
              <CustomDropdown
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={categoryOptions}
                placeholder="Category"
                className="min-w-[120px] flex-1 sm:flex-initial"
              />
              <CustomDropdown
                value={statusFilter}
                onChange={setStatusFilter}
                options={statusOptions}
                placeholder="Status"
                className="min-w-[100px] flex-1 sm:flex-initial"
              />
            </div>
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-lg shadow-sm border mb-20 border-stone-300">
          <div className="p-4 border-b border-stone-300">
            <h2 className="text-lg font-semibold text-gray-900">
              All Products ({products.length})
            </h2>
          </div>

          {/* Horizontal scrolling container for the table */}
          <div className="overflow-x-auto">
            {products.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium">No products found</p>
                <p className="text-sm">
                  {error
                    ? "Please check your server connection"
                    : "Try adding some products or adjusting your search"}
                </p>
              </div>
            ) : (
              <table className="w-full min-w-[700px]">
                <thead className="border-b border-stone-300">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 min-w-[250px]">
                      Product
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 min-w-[100px]">
                      Price
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 min-w-[100px]">
                      Stock/Reorder
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 min-w-[120px]">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500 min-w-[100px]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 bg-gray-200 rounded-md flex items-center justify-center overflow-hidden flex-shrink-0">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = DEFAULT_IMAGES.PRODUCT;
                              }}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="font-medium text-gray-900 block truncate">
                              {product.name}
                            </span>
                            <span className="text-sm text-gray-500">
                              SKU: {product.sku}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-gray-900 font-medium whitespace-nowrap">
                        ₹{product.price.toFixed(2)}
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">
                            {product.stockQuantity} units
                          </div>
                          <div className="text-gray-500">
                            Reorder at: {product.reorderPoint}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getStatusColor(product.status)}`}
                        >
                          {product.status}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleEditProduct(product)}
                            className="p-2 text-gray-600 hover:text-gray-800"
                            disabled={submitting}
                          >
                            <SquarePen size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(product)}
                            className="p-2 text-red-400 hover:text-red-600"
                            disabled={submitting}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Bottom Navigation */}
        {!showAddModal && !showEditModal && !showDeleteModal && (
          <BottomNavigation />
        )}
      </div>

      {/* Add Product Modal using FormModal */}
      <FormModal
        show={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Product"
        subtitle="Enter the details of the new product. Click save when you're done."
        onSave={saveProduct}
        saveText="Save Product"
        isSubmitting={submitting}
        size="md"
      >
        <ProductFormContent
          formData={formData}
          setFormData={setFormData}
          submitting={submitting}
          categoryFormOptions={categoryFormOptions}
        />
      </FormModal>

      {/* Edit Product Modal using FormModal */}
      <FormModal
        show={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Product"
        subtitle="Edit the details of the product. Click save when you're done."
        onSave={saveProduct}
        saveText="Save Changes"
        isSubmitting={submitting}
        size="md"
      >
        <ProductFormContent
          formData={formData}
          setFormData={setFormData}
          submitting={submitting}
          categoryFormOptions={categoryFormOptions}
        />
      </FormModal>

      {/* Delete Product Modal using ConfirmationModal */}
      <ConfirmationModal
        show={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        title="Delete Product?"
        message={`Are you sure you want to delete "${selectedProduct?.name}"? This action cannot be undone.`}
        confirmText="Delete Product"
        cancelText="Cancel"
        isSubmitting={submitting}
        variant="danger"
        icon={AlertTriangle}
      />
    </div>
  );
};

export default ProductManagement;
