import React, { useState, useEffect } from "react";
import TransactionService from "../services/transactionService";
import ProductService from "~/services/productService";
import SupplierService from "~/services/supplierService";
import {
  AlertCircle,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  Filter,
  Search,
} from "lucide-react";

import BottomNavigation from "~/components/bottomNavigation";
import Header from "~/components/header";
import CustomDropdown from "~/components/dropdown";
import CustomDatePicker from "~/components/datePicker";
// Utility functions
const formatCurrency = (value) => {
  return `₹${parseFloat(value || 0).toFixed(2)}`;
};

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusColor = (status) => {
  const colors = {
    pending: "bg-yellow-100 text-yellow-800",
    completed: "bg-green-100 text-green-800",
    failed: "bg-red-100 text-red-800",
    refunded: "bg-blue-100 text-blue-800",
    partial: "bg-orange-100 text-orange-800",
  };
  return colors[status] || "bg-gray-100 text-gray-800";
};

const TransactionManagement = () => {
  // State Management
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);
  const [selectedSupplierProducts, setSelectedSupplierProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Form States
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [formData, setFormData] = useState({
    type: "sale",
    transaction_date: new Date().toISOString().split("T")[0],
    supplier_id: "",
    customer_name: "",
    customer_email: "",
    customer_phone: "",
    payment_method: "cash",
    payment_status: "pending",
    tax_rate: 0,
    discount_amount: 0,
    shipping_cost: 0,
    notes: "",
    items: [
      {
        product_sku: "",
        product_name: "",
        quantity: "",
        unit_price: "",
        tax_rate: "",
        discount_amount: "",
      },
    ],
    reference_number: "",
    invoice_number: "",
    amount_paid: 0,
    amount_due: 0,
  });

  // Filter States
  const [filters, setFilters] = useState({
    type: "",
    payment_status: "",
    start_date: "",
    end_date: "",
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // View States
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  // Load transactions on mount and filter changes
  useEffect(() => {
    loadTransactions();
    loadProducts();
    loadSuppliers();
  }, [filters]);

  const loadProducts = async () => {
    try {
      setLoadingProducts(true);
      const data = await ProductService.getProducts();
      setProducts(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      console.error("Error loading products:", err);
      setProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  };

  const loadSuppliers = async () => {
    try {
      setLoadingSuppliers(true);
      const data = await SupplierService.getSuppliers();
      console.log("SUPPLIERS:", data);

      setSuppliers(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      console.error("Error loading suppliers:", err);
      setSuppliers([]);
    } finally {
      setLoadingSuppliers(false);
    }
  };

  const loadSupplierProducts = async (supplierId) => {
    try {
      const data = await SupplierService.getSupplierProducts(supplierId);
      console.log("Supplier products response:", data);

      const products = data?.data?.associated_products || [];

      console.log("Processed products:", products);
      setSelectedSupplierProducts(products);
    } catch (err) {
      console.error("Error loading supplier products:", err);
      setSelectedSupplierProducts([]);
    }
  };

  const loadTransactions = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await TransactionService.getTransactions(filters);
      console.log("Transactions response:", data); // Debug log

      // Access the nested data property, similar to products and suppliers
      setTransactions(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      setError(err.message || "Failed to load transactions");
      setTransactions([]); // Reset to empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTransaction = async (e) => {
    e.preventDefault();
    try {
      setError(null);

      // Map product_sku to product_id for the API
      const productList =
        formData.type === "purchase" ? selectedSupplierProducts : products;
      const itemsWithProductId = formData.items.map((item) => {
        const product = productList.find((p) => p.sku === item.product_sku);
        return {
          product_id: product?.id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          discount_amount: item.discount_amount || 0,
          tax_rate: item.tax_rate || formData.tax_rate || 0,
        };
      });

      const transactionData = {
        ...formData,
        items: itemsWithProductId,
      };

      // Validate form
      const validation =
        TransactionService.validateTransactionData(transactionData);
      if (!validation.valid) {
        setError(validation.errors.join(", "));
        return;
      }

      await TransactionService.createTransaction(transactionData);
      setSuccessMessage("Transaction created successfully!");
      resetForm();
      setShowCreateForm(false);
      loadTransactions();

      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error("Create error:", err);
      setError(err.message || "Failed to create transaction");
    }
  };

  const handlePaymentStatusChange = (newStatus) => {
    const oldStatus = formData.payment_status;

    // Warn about stock changes
    if (newStatus === "completed" && oldStatus !== "completed") {
      const message =
        formData.type === "sale"
          ? "Changing status to 'completed' will reduce product stock. Continue?"
          : "Changing status to 'completed' will increase product stock. Continue?";

      if (!window.confirm(message)) {
        return; // Don't change if user cancels
      }
    }

    if (newStatus === "refunded" && oldStatus === "completed") {
      const message =
        formData.type === "sale"
          ? "Refunding will restore product stock. Continue?"
          : "Refunding will reduce product stock. Continue?";

      if (!window.confirm(message)) {
        return; // Don't change if user cancels
      }
    }

    setFormData((prev) => ({ ...prev, payment_status: newStatus }));
  };

  const handleUpdateTransaction = async (e) => {
    e.preventDefault();
    try {
      setError(null);

      // Prepare update data with only the fields that can be updated
      const updateData = {
        payment_status: formData.payment_status,
        notes: formData.notes || "",
        reference_number: formData.reference_number || "",
        invoice_number: formData.invoice_number || "",
      };

      // Add amount_paid if provided
      if (formData.amount_paid !== undefined && formData.amount_paid !== "") {
        updateData.amount_paid = parseFloat(formData.amount_paid);
      }

      // Add customer fields for sale transactions
      if (formData.type === "sale") {
        updateData.customer_name = formData.customer_name || "";
        updateData.customer_email = formData.customer_email || "";
        updateData.customer_phone = formData.customer_phone || "";
      }

      await TransactionService.updateTransaction(
        editingTransaction.id,
        updateData
      );

      setSuccessMessage("Transaction updated successfully!");
      resetForm();
      setEditingTransaction(null);
      setShowCreateForm(false);
      loadTransactions();

      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error("Update error:", err);
      setError(err.message || "Failed to update transaction");
    }
  };

  const handleDeleteTransaction = async (id) => {
    if (window.confirm("Are you sure you want to delete this transaction?")) {
      try {
        setError(null);
        await TransactionService.deleteTransaction(id);
        setSuccessMessage("Transaction deleted successfully!");
        loadTransactions();
        setTimeout(() => setSuccessMessage(null), 3000);
      } catch (err) {
        setError(err.message || "Failed to delete transaction");
      }
    }
  };

  const handleEditTransaction = async (transaction) => {
    setEditingTransaction(transaction);
    setFormData({
      type: transaction.type,
      transaction_date: transaction.transaction_date,
      supplier_id: transaction.supplier_id || "",
      customer_name: transaction.customer_name || "",
      customer_email: transaction.customer_email || "",
      customer_phone: transaction.customer_phone || "",
      payment_method: transaction.payment_method || "",
      payment_status: transaction.payment_status,
      tax_rate: transaction.tax_rate || 0,
      discount_amount: transaction.discount_amount || 0,
      shipping_cost: transaction.shipping_cost || 0,
      reference_number: transaction.reference_number || "", // ADD THIS
      invoice_number: transaction.invoice_number || "", // ADD THIS
      amount_paid: transaction.amount_paid || 0, // ADD THIS
      notes: transaction.notes || "",
      items:
        transaction.items?.map((item) => ({
          product_sku: item.product_sku,
          product_name: item.product_name,
          quantity: item.quantity,
          unit_price: item.unit_price,
          tax_rate: item.tax_rate || "",
          discount_amount: item.discount_amount || "", // ADD discount_amount
        })) || [],
    });

    // Load supplier products if editing a purchase transaction
    if (transaction.type === "purchase" && transaction.supplier_id) {
      await loadSupplierProducts(transaction.supplier_id);
    }

    setShowCreateForm(true);
  };

  const handleProductSelect = (index, sku) => {
    // Use supplier products for purchase, all products for sale
    const productList =
      formData.type === "purchase" ? selectedSupplierProducts : products;
    const selectedProduct = productList.find((p) => p.sku === sku);

    if (selectedProduct) {
      const newItems = [...formData.items];
      newItems[index] = {
        ...newItems[index],
        product_sku: selectedProduct.sku,
        product_name: selectedProduct.name,
        unit_price: selectedProduct.price,
      };
      setFormData((prev) => ({ ...prev, items: newItems }));
    }
  };

  const getProductStock = (sku) => {
    const productList =
      formData.type === "purchase" ? selectedSupplierProducts : products;
    const product = productList.find((p) => p.sku === sku);
    return product?.stock_quantity || 0;
  };

  const handleSupplierSelect = async (supplierId) => {
    setFormData((prev) => ({
      ...prev,
      supplier_id: supplierId,
      items: [
        {
          product_sku: "",
          product_name: "",
          quantity: "",
          unit_price: "",
          tax_rate: "",
        },
      ],
    }));

    if (supplierId) {
      setSelectedSupplierProducts([]); // Clear first to show loading state
      await loadSupplierProducts(supplierId);
    } else {
      setSelectedSupplierProducts([]);
    }
  };

  const resetForm = () => {
    setFormData({
      type: "sale",
      transaction_date: new Date().toISOString().split("T")[0],
      supplier_id: "",
      customer_name: "",
      customer_email: "",
      customer_phone: "",
      payment_method: "cash",
      payment_status: "pending",
      tax_rate: 0,
      discount_amount: 0,
      shipping_cost: 0,
      notes: "",
      items: [
        {
          product_sku: "",
          product_name: "",
          quantity: "",
          unit_price: "",
          tax_rate: "",
          discount_amount: "",
        },
      ],
      reference_number: "",
      invoice_number: "",
      amount_paid: 0,
      amount_due: 0,
    });
    setEditingTransaction(null);
    setSelectedSupplierProducts([]);
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.items];

    // Validate quantity for sales
    if (field === "quantity" && formData.type === "sale") {
      const productSku = newItems[index].product_sku;
      if (productSku) {
        const availableStock = getProductStock(productSku);
        const requestedQty = parseInt(value) || 0;

        if (requestedQty > availableStock) {
          setError(
            `Quantity cannot exceed available stock (${availableStock})`
          );
          value = availableStock.toString();
          setTimeout(() => setError(null), 3000);
        }
      }
    }

    newItems[index] = { ...newItems[index], [field]: value };
    setFormData((prev) => ({ ...prev, items: newItems }));
  };

  const addItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          product_sku: "",
          product_name: "",
          quantity: "",
          unit_price: "",
          tax_rate: "",
          discount_amount: "",
        },
      ],
    }));
  };

  const removeItem = (index) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const filteredTransactions = transactions.filter((t) => {
    // Search filter
    const matchesSearch =
      t.transaction_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.supplier_name?.toLowerCase().includes(searchQuery.toLowerCase());

    // Type filter
    const matchesType = !filters.type || t.type === filters.type;

    // Payment status filter
    const matchesStatus =
      !filters.payment_status || t.payment_status === filters.payment_status;

    // Start date filter
    const matchesStartDate =
      !filters.start_date ||
      new Date(t.transaction_date) >= new Date(filters.start_date);

    // End date filter
    const matchesEndDate =
      !filters.end_date ||
      new Date(t.transaction_date) <= new Date(filters.end_date);

    return (
      matchesSearch &&
      matchesType &&
      matchesStatus &&
      matchesStartDate &&
      matchesEndDate
    );
  });

  // Calculate totals
  const totals = filteredTransactions.reduce(
    (acc, t) => ({
      count: acc.count + 1,
      amount: acc.amount + (t.total_amount || 0),
    }),
    { count: 0, amount: 0 }
  );

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <Header></Header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto pb-20">
        <div className="max-w-7xl mx-auto px-4 py-6">
          {/* Alert Messages */}
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-red-800">Error</h3>
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-700 font-medium">{successMessage}</p>
            </div>
          )}

          {/* Header Section */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
              <p className="text-gray-600 mt-1">
                Manage your sales and purchases
              </p>
            </div>
            <button
              onClick={() => {
                resetForm();
                setShowCreateForm(!showCreateForm);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              New Transaction
            </button>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-4 rounded-lg shadow">
              <p className="text-gray-600 text-sm">Total Transactions</p>
              <p className="text-2xl font-bold text-gray-900">{totals.count}</p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow">
              <p className="text-gray-600 text-sm">Total Amount</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(totals.amount)}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow">
              <p className="text-gray-600 text-sm">Average Amount</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(
                  totals.count > 0 ? totals.amount / totals.count : 0
                )}
              </p>
            </div>
          </div>

          {/* Create/Edit Form */}
          {showCreateForm && (
            <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">
                {editingTransaction
                  ? "Edit Transaction"
                  : "Create New Transaction"}
              </h2>
              <form
                onSubmit={
                  editingTransaction
                    ? handleUpdateTransaction
                    : handleCreateTransaction
                }
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {/* Type Dropdown */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type
                    </label>
                    <CustomDropdown
                      value={formData.type}
                      onChange={(value) =>
                        setFormData((prev) => ({ ...prev, type: value }))
                      }
                      options={[
                        { value: "sale", label: "Sale" },
                        { value: "purchase", label: "Purchase" },
                      ]}
                      placeholder="Select type"
                      searchable={false}
                    />
                  </div>

                  {/* DatePicker */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date
                    </label>
                    <CustomDatePicker
                      value={formData.transaction_date}
                      onChange={(date) =>
                        setFormData((prev) => ({
                          ...prev,
                          transaction_date: date,
                        }))
                      }
                    />
                  </div>

                  {formData.type === "purchase" && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Supplier
                      </label>
                      <CustomDropdown
                        value={formData.supplier_id}
                        onChange={(value) => handleSupplierSelect(value)}
                        options={suppliers.map((supplier) => ({
                          value: supplier.id,
                          label: supplier.company_name,
                        }))}
                        placeholder="Select supplier"
                        searchable={true}
                      />
                    </div>
                  )}
                  {formData.type === "sale" && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Customer Name
                        </label>
                        <input
                          type="text"
                          name="customer_name"
                          value={formData.customer_name}
                          onChange={handleFormChange}
                          placeholder="Customer name"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Customer Email
                        </label>
                        <input
                          type="email"
                          name="customer_email"
                          value={formData.customer_email}
                          onChange={handleFormChange}
                          placeholder="customer@example.com"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Customer Phone
                        </label>
                        <input
                          type="tel"
                          name="customer_phone"
                          value={formData.customer_phone}
                          onChange={handleFormChange}
                          placeholder="+91 1234567890"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      {/* Payment Dropdown */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Payment Method
                        </label>
                        <CustomDropdown
                          value={formData.payment_method}
                          onChange={(value) =>
                            setFormData((prev) => ({
                              ...prev,
                              payment_method: value,
                            }))
                          }
                          options={[
                            { value: "cash", label: "Cash" },
                            { value: "card", label: "Card" },
                            { value: "upi", label: "UPI" },
                            { value: "bank_transfer", label: "Bank Transfer" },
                            { value: "cheque", label: "Cheque" },
                          ]}
                          placeholder="Select payment method"
                          searchable={false}
                        />
                      </div>
                    </>
                  )}

                  {/* Payment Status Dropdown */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Payment Status
                    </label>
                    <CustomDropdown
                      value={formData.payment_status}
                      onChange={handlePaymentStatusChange}
                      options={[
                        { value: "pending", label: "Pending" },
                        { value: "completed", label: "Completed" },
                        { value: "partial", label: "Partial" },
                        { value: "failed", label: "Failed" },
                        { value: "refunded", label: "Refunded" },
                      ]}
                      placeholder="Select payment status"
                      searchable={false}
                    />
                  </div>

                  {!editingTransaction && (
                    <div className="col-span-2">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <p className="text-sm text-blue-800">
                          <strong>Note:</strong> Product stock will only be
                          updated when payment status is set to "completed".
                          {formData.type === "sale"
                            ? " Stock will decrease for sales."
                            : " Stock will increase for purchases."}
                        </p>
                      </div>
                    </div>
                  )}

                  {editingTransaction &&
                    editingTransaction.payment_status !== "completed" && (
                      <div className="col-span-2">
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                          <p className="text-sm text-yellow-800">
                            <strong>Warning:</strong> Changing payment status to
                            "completed" will update product stock. Setting to
                            "refunded" will reverse stock changes.
                          </p>
                        </div>
                      </div>
                    )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tax Rate (%)
                    </label>
                    <input
                      type="number"
                      name="tax_rate"
                      value={formData.tax_rate}
                      onChange={handleFormChange}
                      placeholder="0"
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Discount Amount
                    </label>
                    <input
                      type="number"
                      name="discount_amount"
                      value={formData.discount_amount}
                      onChange={handleFormChange}
                      placeholder="0"
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Shipping Cost
                    </label>
                    <input
                      type="number"
                      name="shipping_cost"
                      value={formData.shipping_cost}
                      onChange={handleFormChange}
                      placeholder="0"
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reference Number
                    </label>
                    <input
                      type="text"
                      name="reference_number"
                      value={formData.reference_number}
                      onChange={handleFormChange}
                      placeholder="PO/Reference number"
                      maxLength="50"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Invoice Number
                    </label>
                    <input
                      type="text"
                      name="invoice_number"
                      value={formData.invoice_number}
                      onChange={handleFormChange}
                      placeholder="Invoice number"
                      maxLength="50"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Amount Paid
                    </label>
                    <input
                      type="number"
                      name="amount_paid"
                      value={formData.amount_paid}
                      onChange={handleFormChange}
                      placeholder="0"
                      step="0.01"
                      min="0"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Notes */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes
                  </label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleFormChange}
                    placeholder="Add notes for this transaction"
                    rows="2"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Items Section */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Items
                    </h3>
                    <button
                      type="button"
                      onClick={addItem}
                      className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                    >
                      + Add Item
                    </button>
                  </div>

                  {formData.items.map((item, index) => (
                    <div
                      key={index}
                      className="flex flex-wrap gap-2 mb-6 p-3 bg-gray-50 rounded items-start"
                    >
                      <div className="flex-1 min-w-[200px]">
                        <CustomDropdown
                          value={item.product_sku}
                          onChange={(value) =>
                            handleProductSelect(index, value)
                          }
                          options={(formData.type === "purchase"
                            ? selectedSupplierProducts
                            : products
                          ).map((product) => ({
                            value: product.sku,
                            label: `${product.name} (${product.sku})`,
                          }))}
                          placeholder={
                            formData.type === "purchase" &&
                            !formData.supplier_id
                              ? "Select supplier first"
                              : formData.type === "purchase" &&
                                  selectedSupplierProducts.length === 0
                                ? "Loading products..."
                                : "Select Product"
                          }
                          searchable={true}
                          disabled={
                            formData.type === "purchase" &&
                            (!formData.supplier_id ||
                              selectedSupplierProducts.length === 0)
                          }
                        />
                      </div>
                      <div className="relative flex-1 min-w-[120px]">
                        <input
                          type="number"
                          placeholder="Quantity"
                          value={item.quantity}
                          onChange={(e) =>
                            handleItemChange(index, "quantity", e.target.value)
                          }
                          min="1"
                          max={
                            formData.type === "sale" && item.product_sku
                              ? getProductStock(item.product_sku)
                              : undefined
                          }
                          className="px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-full"
                        />
                        {formData.type === "sale" && item.product_sku && (
                          <span className="text-xs text-gray-500 absolute -bottom-5 left-0 whitespace-nowrap">
                            Stock: {getProductStock(item.product_sku)}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-[120px]">
                        <input
                          type="number"
                          placeholder="Unit Price"
                          value={item.unit_price}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "unit_price",
                              e.target.value
                            )
                          }
                          step="0.01"
                          className="px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-full"
                        />
                      </div>

                      <div className="flex-1 min-w-[120px]">
                        <input
                          type="number"
                          placeholder="Item Discount"
                          value={item.discount_amount || ""}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "discount_amount",
                              e.target.value
                            )
                          }
                          step="0.01"
                          min="0"
                          className="px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-full"
                        />
                      </div>
                      <div className="flex-1 min-w-[100px]">
                        <input
                          type="number"
                          placeholder="Tax %"
                          value={item.tax_rate}
                          onChange={(e) =>
                            handleItemChange(index, "tax_rate", e.target.value)
                          }
                          step="0.01"
                          className="px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-full"
                        />
                      </div>
                      <div className="flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="px-4 py-2 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors h-[38px]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Form Actions */}
                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium"
                  >
                    {editingTransaction
                      ? "Update Transaction"
                      : "Create Transaction"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateForm(false);
                      resetForm();
                    }}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Search and Filters */}
          <div className="bg-white rounded-lg shadow p-4 mb-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by transaction ID, customer, or supplier..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Filter className="w-5 h-5" />
                Filters
              </button>
            </div>

            {showFilters && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
                <CustomDropdown
                  value={filters.type}
                  onChange={(value) => handleFilterChange("type", value)}
                  options={[
                    { value: "", label: "All Types" },
                    { value: "sale", label: "Sales" },
                    { value: "purchase", label: "Purchases" },
                  ]}
                  placeholder="All Types"
                  searchable={false}
                />

                <CustomDropdown
                  value={filters.payment_status}
                  onChange={(value) =>
                    handleFilterChange("payment_status", value)
                  }
                  options={[
                    { value: "", label: "All Statuses" },
                    { value: "pending", label: "Pending" },
                    { value: "completed", label: "Completed" },
                    { value: "partial", label: "Partial" },
                    { value: "failed", label: "Failed" },
                    { value: "refunded", label: "Refunded" },
                  ]}
                  placeholder="All Statuses"
                  searchable={false}
                />

                <div>
                  <CustomDatePicker
                    value={filters.start_date}
                    onChange={(date) => handleFilterChange("start_date", date)}
                  />
                </div>

                <div>
                  <CustomDatePicker
                    value={filters.end_date}
                    onChange={(date) => handleFilterChange("end_date", date)}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Transactions List */}
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-12">
                <p className="text-gray-600">Loading transactions...</p>
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <p className="text-gray-600 mb-4">No transactions found</p>
                {transactions.length === 0 && (
                  <button
                    onClick={() => {
                      resetForm();
                      setShowCreateForm(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
                  >
                    <Plus className="w-5 h-5" />
                    Create your first transaction
                  </button>
                )}
              </div>
            ) : (
              <div className="hidden md:block bg-white rounded-lg shadow overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                        ID
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                        Type
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                        Customer/Supplier
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredTransactions.map((transaction) => (
                      <tr
                        key={transaction.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          {transaction.transaction_id}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${
                              transaction.type === "sale"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-purple-100 text-purple-800"
                            }`}
                          >
                            {transaction.type === "sale" ? "Sale" : "Purchase"}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {transaction.customer_name ||
                            transaction.supplier_name ||
                            "-"}
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          {formatCurrency(transaction.total_amount)}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(transaction.payment_status)}`}
                          >
                            {transaction.payment_status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {formatDate(transaction.transaction_date)}
                        </td>
                        <td className="px-6 py-4 text-sm flex gap-2">
                          <button
                            onClick={() => {
                              setSelectedTransaction(transaction);
                              setShowDetails(true);
                            }}
                            className="text-blue-600 hover:text-blue-800 font-medium"
                          >
                            View
                          </button>
                          <button
                            onClick={() => handleEditTransaction(transaction)}
                            className="text-yellow-600 hover:text-yellow-800"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              handleDeleteTransaction(transaction.id)
                            }
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Mobile View */}
            <div className="md:hidden space-y-3">
              {filteredTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="bg-white rounded-lg shadow p-4"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {transaction.transaction_id}
                      </p>
                      <p className="text-sm text-gray-600">
                        {formatDate(transaction.transaction_date)}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(transaction.payment_status)}`}
                    >
                      {transaction.payment_status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mb-2">
                    <span className="font-medium">
                      {transaction.customer_name ||
                        transaction.supplier_name ||
                        "-"}
                    </span>
                  </p>
                  <p className="text-lg font-bold text-gray-900 mb-3">
                    {formatCurrency(transaction.total_amount)}
                  </p>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => {
                        setSelectedTransaction(transaction);
                        setShowDetails(true);
                      }}
                      className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                    >
                      View
                    </button>
                    <button
                      onClick={() => handleEditTransaction(transaction)}
                      className="px-3 py-1 text-sm bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteTransaction(transaction.id)}
                      className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Details Modal */}
      {showDetails && selectedTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-96 overflow-y-auto">
            <div className="sticky top-0 bg-gray-50 border-b p-4 flex justify-between items-center">
              <h2 className="text-xl font-bold">Transaction Details</h2>
              <button
                onClick={() => setShowDetails(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-600">Transaction ID</p>
                  <p className="font-semibold text-gray-900">
                    {selectedTransaction.transaction_id}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Type</p>
                  <p className="font-semibold text-gray-900 capitalize">
                    {selectedTransaction.type}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Date</p>
                  <p className="font-semibold text-gray-900">
                    {formatDate(selectedTransaction.transaction_date)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <span
                    className={`inline-block px-2 py-1 rounded text-xs font-medium ${getStatusColor(selectedTransaction.payment_status)}`}
                  >
                    {selectedTransaction.payment_status}
                  </span>
                </div>
                {selectedTransaction.customer_name && (
                  <>
                    <div>
                      <p className="text-sm text-gray-600">Customer</p>
                      <p className="font-semibold text-gray-900">
                        {selectedTransaction.customer_name}
                      </p>
                    </div>
                    {selectedTransaction.customer_email && (
                      <div>
                        <p className="text-sm text-gray-600">Email</p>
                        <p className="font-semibold text-gray-900">
                          {selectedTransaction.customer_email}
                        </p>
                      </div>
                    )}
                  </>
                )}
                {selectedTransaction.supplier_name && (
                  <div>
                    <p className="text-sm text-gray-600">Supplier</p>
                    <p className="font-semibold text-gray-900">
                      {selectedTransaction.supplier_name}
                    </p>
                  </div>
                )}
              </div>

              {selectedTransaction.reference_number && (
                <div>
                  <p className="text-sm text-gray-600">Reference Number</p>
                  <p className="font-semibold text-gray-900">
                    {selectedTransaction.reference_number}
                  </p>
                </div>
              )}

              {selectedTransaction.invoice_number && (
                <div>
                  <p className="text-sm text-gray-600">Invoice Number</p>
                  <p className="font-semibold text-gray-900">
                    {selectedTransaction.invoice_number}
                  </p>
                </div>
              )}

              <div>
                <p className="text-sm text-gray-600">Amount Paid</p>
                <p className="font-semibold text-gray-900">
                  {formatCurrency(selectedTransaction.amount_paid)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-600">Amount Due</p>
                <p className="font-semibold text-gray-900">
                  {formatCurrency(selectedTransaction.amount_due)}
                </p>
              </div>

              {/* Items */}
              <div className="mt-6">
                <h3 className="font-semibold text-gray-900 mb-3">Items</h3>
                <div className="space-y-2">
                  {selectedTransaction.items?.map((item, idx) => (
                    <div key={idx} className="bg-gray-50 p-3 rounded">
                      <p className="font-medium text-gray-900">
                        {item.product_name}
                      </p>

                      {/* NEW GRID WITH ALL FIELDS */}
                      <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 mt-1">
                        <p>Qty: {item.quantity}</p>
                        <p>Unit Price: {formatCurrency(item.unit_price)}</p>
                        <p>
                          Item Discount: {formatCurrency(item.discount_amount)}
                        </p>
                        <p>Tax: {formatCurrency(item.tax_amount)}</p>
                        <p className="col-span-2 font-medium">
                          Total: {formatCurrency(item.line_total)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="mt-6 border-t pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Subtotal</p>
                    <p className="font-semibold text-gray-900">
                      {formatCurrency(selectedTransaction.subtotal)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Tax</p>
                    <p className="font-semibold text-gray-900">
                      {formatCurrency(selectedTransaction.tax_amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Discount</p>
                    <p className="font-semibold text-gray-900">
                      {formatCurrency(selectedTransaction.discount_amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Shipping</p>
                    <p className="font-semibold text-gray-900">
                      {formatCurrency(selectedTransaction.shipping_cost)}
                    </p>
                  </div>
                  <div className="col-span-2 border-t pt-2">
                    <p className="text-sm text-gray-600">Total</p>
                    <p className="text-lg font-bold text-gray-900">
                      {formatCurrency(selectedTransaction.total_amount)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <BottomNavigation></BottomNavigation>
    </div>
  );
};

export default TransactionManagement;
