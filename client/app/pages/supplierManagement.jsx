import React, { useState, useEffect } from "react";
import { Plus, Search, AlertTriangle, X, Loader2 } from "lucide-react";
import BottomNavigation from "../components/bottomNavigation";
import Header from "../components/header";
import Modal, { ConfirmationModal, FormModal } from "../components/modal";
import supplierService from "../services/supplierService";
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from "../utils/constant";
import ProductService from "~/services/productService";

const SupplierManagement = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showManageProductsDialog, setShowManageProductsDialog] =
    useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [selectedSupplierProducts, setSelectedSupplierProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newSupplier, setNewSupplier] = useState({
    company_name: "",
    contact_person: "",
    email: "",
    phone: "",
    address: "",
    product_ids: [],
  });
  const [availableProducts, setAvailableProducts] = useState([]);

  // Fetch suppliers from API using service
  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await supplierService.getSuppliers();

      // Fetch associated products for each supplier
      const suppliersWithProducts = await Promise.all(
        (data.data || []).map(async (supplier) => {
          try {
            const productsData = await supplierService.getSupplierProducts(
              supplier.id
            );
            return {
              ...supplier,
              associated_products: productsData.data?.associated_products || [],
            };
          } catch (err) {
            console.warn(
              `Failed to fetch products for supplier ${supplier.id}:`,
              err
            );
            return { ...supplier, associated_products: [] };
          }
        })
      );

      setSuppliers(suppliersWithProducts);
    } catch (err) {
      console.error("Error fetching suppliers:", err);
      setError(err.message || ERROR_MESSAGES.SERVER_ERROR);
    } finally {
      setLoading(false);
    }
  };

 const fetchAvailableProducts = async () => {
   try {
     const response = await ProductService.getProducts();
     setAvailableProducts(response.data || []);
   } catch (err) {
     console.error("Error fetching products:", err);
     setAvailableProducts([]);
   }
 };

  // Load data on component mount
  useEffect(() => {
    fetchSuppliers();
    fetchAvailableProducts();
  }, []);

  // Create new supplier using service
  const createSupplier = async (supplierData) => {
    try {
      setIsSubmitting(true);
      await supplierService.createSupplier(supplierData);

      // Refresh the suppliers list
      await fetchSuppliers();
      return { success: true, message: SUCCESS_MESSAGES.SUPPLIER_ADDED };
    } catch (err) {
      console.error("Error creating supplier:", err);
      setError(err.message || ERROR_MESSAGES.SERVER_ERROR);
      return { success: false, error: err.message };
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update supplier details using service
  const updateSupplierDetails = async (id, supplierData) => {
    try {
      setIsSubmitting(true);
      const data = await supplierService.updateSupplierDetails(
        id,
        supplierData
      );

      // Update local state
      setSuppliers((prev) =>
        prev.map((supplier) =>
          supplier.id === id
            ? {
                ...supplier,
                ...data.data,
                associated_products:
                  data.data.associated_products || supplier.associated_products,
              }
            : supplier
        )
      );
      return { success: true, message: SUCCESS_MESSAGES.SUPPLIER_UPDATED };
    } catch (err) {
      console.error("Error updating supplier details:", err);
      setError(err.message || ERROR_MESSAGES.SERVER_ERROR);
      return { success: false, error: err.message };
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update supplier products using service
  const updateSupplierProducts = async (id, productIds) => {
    try {
      setIsSubmitting(true);
      const data = await supplierService.updateSupplierProducts(id, productIds);

      // Update local state
      setSuppliers((prev) =>
        prev.map((supplier) =>
          supplier.id === id
            ? {
                ...supplier,
                associated_products: data.data.associated_products || [],
              }
            : supplier
        )
      );
      return { success: true, message: SUCCESS_MESSAGES.SUPPLIER_UPDATED };
    } catch (err) {
      console.error("Error updating supplier products:", err);
      setError(err.message || ERROR_MESSAGES.SERVER_ERROR);
      return { success: false, error: err.message };
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete supplier using service
  const deleteSupplier = async (id) => {
    try {
      setIsSubmitting(true);
      await supplierService.deleteSupplier(id);

      setSuppliers((prev) => prev.filter((supplier) => supplier.id !== id));
      return { success: true, message: SUCCESS_MESSAGES.SUPPLIER_DELETED };
    } catch (err) {
      console.error("Error deleting supplier:", err);
      setError(err.message || ERROR_MESSAGES.SERVER_ERROR);
      return { success: false, error: err.message };
    } finally {
      setIsSubmitting(false);
    }
  };

  // Event handlers
  const handleDelete = (supplier) => {
    setSelectedSupplier(supplier);
    setShowDeleteDialog(true);
  };

  const confirmDelete = async () => {
    if (selectedSupplier) {
      const result = await deleteSupplier(selectedSupplier.id);
      if (result.success) {
        setShowDeleteDialog(false);
        setSelectedSupplier(null);
      }
    }
  };

  const handleEdit = (supplier) => {
    setSelectedSupplier({ ...supplier });
    setShowEditDialog(true);
  };

  const handleManageProducts = async (supplier) => {
    setSelectedSupplier(supplier);
    const currentProductIds =
      supplier.associated_products?.map((p) => p.id) || [];
    setSelectedSupplierProducts(currentProductIds);
    setShowManageProductsDialog(true);
  };

  const handleAddNew = () => {
    setNewSupplier({
      company_name: "",
      contact_person: "",
      email: "",
      phone: "",
      address: "",
      product_ids: [],
    });
    setShowAddDialog(true);
  };

  const saveNewSupplier = async () => {
    if (
      !newSupplier.company_name ||
      !newSupplier.contact_person ||
      !newSupplier.email
    ) {
      setError(ERROR_MESSAGES.REQUIRED_FIELDS);
      return;
    }

    const result = await createSupplier(newSupplier);
    if (result.success) {
      setShowAddDialog(false);
      setNewSupplier({
        company_name: "",
        contact_person: "",
        email: "",
        phone: "",
        address: "",
        product_ids: [],
      });
    }
  };

  const saveEditedSupplier = async () => {
    if (
      !selectedSupplier.company_name ||
      !selectedSupplier.contact_person ||
      !selectedSupplier.email
    ) {
      setError(ERROR_MESSAGES.REQUIRED_FIELDS);
      return;
    }

    const supplierData = {
      company_name: selectedSupplier.company_name,
      contact_person: selectedSupplier.contact_person,
      email: selectedSupplier.email,
      phone: selectedSupplier.phone || "",
      address: selectedSupplier.address || "",
    };

    const result = await updateSupplierDetails(
      selectedSupplier.id,
      supplierData
    );
    if (result.success) {
      setShowEditDialog(false);
      setSelectedSupplier(null);
    }
  };

  const saveProductChanges = async () => {
    const result = await updateSupplierProducts(
      selectedSupplier.id,
      selectedSupplierProducts
    );
    if (result.success) {
      setShowManageProductsDialog(false);
      setSelectedSupplier(null);
      setSelectedSupplierProducts([]);
    }
  };

  const toggleProductSelection = (productId, isNew = false) => {
    if (isNew) {
      const product_ids = newSupplier.product_ids.includes(productId)
        ? newSupplier.product_ids.filter((id) => id !== productId)
        : [...newSupplier.product_ids, productId];
      setNewSupplier({ ...newSupplier, product_ids });
    } else {
      const updatedIds = selectedSupplierProducts.includes(productId)
        ? selectedSupplierProducts.filter((id) => id !== productId)
        : [...selectedSupplierProducts, productId];
      setSelectedSupplierProducts(updatedIds);
    }
  };

  const filteredSuppliers = suppliers.filter(
    (supplier) =>
      supplier.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supplier.contact_person?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900">
            Supplier Management
          </h2>
          <button
            onClick={handleAddNew}
            className="flex items-center space-x-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
            disabled={isSubmitting}
          >
            <Plus size={20} />
            <span>Add New Supplier</span>
          </button>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            <div className="flex justify-between items-center">
              <span>{error}</span>
              <button
                onClick={() => setError(null)}
                className="text-red-700 hover:text-red-900"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow">
          <div className="p-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-semibold text-gray-900">
                Supplier Details
              </h3>
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                  size={20}
                />
                <input
                  type="text"
                  placeholder="Search Suppliers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex justify-center items-center p-8">
                <Loader2 className="animate-spin h-6 w-6" />
                <span className="ml-2">Loading suppliers...</span>
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Company Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact Person
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Phone
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Address
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Associated Products
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredSuppliers.map((supplier) => (
                    <tr
                      key={supplier.id}
                      className={`${supplier.id % 2 === 0 ? "bg-zinc-100 hover:bg-zinc-300" : "bg-white hover:bg-slate-100"}`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {supplier.company_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {supplier.contact_person}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {supplier.email}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {supplier.phone || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-xs">
                        <div className="truncate">
                          {supplier.address || "N/A"}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-sm">
                        <div className="flex flex-wrap gap-1">
                          {(supplier.associated_products || []).map(
                            (product, index) => (
                              <span
                                key={index}
                                className="inline-block px-2 py-1 text-xs bg-zinc-200 text-gray-700 rounded-full whitespace-nowrap"
                              >
                                {product.name}
                              </span>
                            )
                          )}
                          {(!supplier.associated_products ||
                            supplier.associated_products.length === 0) && (
                            <span className="text-xs text-gray-400 italic">
                              No products
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex flex-col space-y-2">
                          <button
                            onClick={() => handleEdit(supplier)}
                            className="text-teal-600 hover:text-teal-900 border border-teal-600 text-xs px-3 py-1 rounded hover:bg-teal-50"
                            disabled={isSubmitting}
                          >
                            Edit Details
                          </button>
                          <button
                            onClick={() => handleManageProducts(supplier)}
                            className="text-teal-600 hover:text-teal-900 border border-teal-600 text-xs px-3 py-1 rounded hover:bg-teal-50"
                            disabled={isSubmitting}
                          >
                            Manage Products
                          </button>
                          <button
                            onClick={() => handleDelete(supplier)}
                            className="text-white bg-red-600 hover:bg-red-700 text-xs px-3 py-1 rounded"
                            disabled={isSubmitting}
                          >
                            Delete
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
      </div>

      {!showAddDialog &&
        !showEditDialog &&
        !showDeleteDialog &&
        !showManageProductsDialog && <BottomNavigation />}

      <ConfirmationModal
        show={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={confirmDelete}
        title="Delete Supplier?"
        message="Are you sure? All the values associated with this supplier will be lost."
        confirmText="Delete Supplier"
        isSubmitting={isSubmitting}
        icon={AlertTriangle}
        variant="danger"
      />

      <FormModal
        show={showAddDialog}
        onClose={() => setShowAddDialog(false)}
        title="Add New Supplier"
        subtitle="Add the details of the new supplier. Click save when you're done."
        onSave={saveNewSupplier}
        saveText="Save changes"
        isSubmitting={isSubmitting}
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Company Name *
          </label>
          <input
            type="text"
            value={newSupplier.company_name}
            onChange={(e) =>
              setNewSupplier({ ...newSupplier, company_name: e.target.value })
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Contact Person *
          </label>
          <input
            type="text"
            value={newSupplier.contact_person}
            onChange={(e) =>
              setNewSupplier({ ...newSupplier, contact_person: e.target.value })
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email *
          </label>
          <input
            type="email"
            value={newSupplier.email}
            onChange={(e) =>
              setNewSupplier({ ...newSupplier, email: e.target.value })
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Phone
          </label>
          <input
            type="tel"
            value={newSupplier.phone}
            onChange={(e) =>
              setNewSupplier({ ...newSupplier, phone: e.target.value })
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Address
          </label>
          <input
            type="text"
            value={newSupplier.address}
            onChange={(e) =>
              setNewSupplier({ ...newSupplier, address: e.target.value })
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Associated Products
          </label>
          <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-200 rounded-lg p-3">
            {availableProducts.map((product) => (
              <label key={product.id} className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={newSupplier.product_ids.includes(product.id)}
                  onChange={() => toggleProductSelection(product.id, true)}
                  className="text-teal-600 focus:ring-teal-500"
                />
                <span className="text-sm text-gray-700">{product.name}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap gap-1 mt-2">
            {newSupplier.product_ids.map((productId) => {
              const product = availableProducts.find((p) => p.id === productId);
              return product ? (
                <span
                  key={productId}
                  className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded"
                >
                  {product.name}
                  <button
                    onClick={() => toggleProductSelection(productId, true)}
                    className="ml-1 text-gray-400 hover:text-gray-600"
                  >
                    <X size={12} />
                  </button>
                </span>
              ) : null;
            })}
          </div>
        </div>
      </FormModal>

      <FormModal
        show={showEditDialog}
        onClose={() => setShowEditDialog(false)}
        title="Edit Supplier Details"
        subtitle={`Edit the details of ${selectedSupplier?.company_name}. Click save when you're done.`}
        onSave={saveEditedSupplier}
        saveText="Save changes"
        isSubmitting={isSubmitting}
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Company Name *
          </label>
          <input
            type="text"
            value={selectedSupplier?.company_name || ""}
            onChange={(e) =>
              setSelectedSupplier({
                ...selectedSupplier,
                company_name: e.target.value,
              })
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Contact Person *
          </label>
          <input
            type="text"
            value={selectedSupplier?.contact_person || ""}
            onChange={(e) =>
              setSelectedSupplier({
                ...selectedSupplier,
                contact_person: e.target.value,
              })
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email *
          </label>
          <input
            type="email"
            value={selectedSupplier?.email || ""}
            onChange={(e) =>
              setSelectedSupplier({
                ...selectedSupplier,
                email: e.target.value,
              })
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Phone
          </label>
          <input
            type="tel"
            value={selectedSupplier?.phone || ""}
            onChange={(e) =>
              setSelectedSupplier({
                ...selectedSupplier,
                phone: e.target.value,
              })
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Address
          </label>
          <textarea
            value={selectedSupplier?.address || ""}
            onChange={(e) =>
              setSelectedSupplier({
                ...selectedSupplier,
                address: e.target.value,
              })
            }
            rows={3}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            placeholder="Enter full address"
          />
        </div>
      </FormModal>

      <Modal
        show={showManageProductsDialog}
        onClose={() => setShowManageProductsDialog(false)}
        title="Manage Products"
        isSubmitting={isSubmitting}
      >
        <div className="py-2 px-4">
          <p className="text-sm text-gray-500 mb-4">
            Manage associated products for{" "}
            <strong>{selectedSupplier?.company_name}</strong>
          </p>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Available Products
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3 mb-4">
              {availableProducts.map((product) => (
                <label key={product.id} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={selectedSupplierProducts.includes(product.id)}
                    onChange={() => toggleProductSelection(product.id, false)}
                    className="text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-sm text-gray-700">{product.name}</span>
                </label>
              ))}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Selected Products
              </label>
              <div className="flex flex-wrap gap-1 min-h-[40px] border border-gray-200 rounded-lg p-3 mb-6">
                {selectedSupplierProducts.length > 0 ? (
                  selectedSupplierProducts.map((productId) => {
                    const product = availableProducts.find(
                      (p) => p.id === productId
                    );
                    return product ? (
                      <span
                        key={productId}
                        className="inline-flex items-center px-2 py-1 text-xs bg-teal-100 text-teal-800 rounded"
                      >
                        {product.name}
                        <button
                          onClick={() =>
                            toggleProductSelection(productId, false)
                          }
                          className="ml-1 text-teal-600 hover:text-teal-800"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ) : null;
                  })
                ) : (
                  <span className="text-sm text-gray-400 italic">
                    No products selected
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex space-x-3">
            <button
              onClick={() => setShowManageProductsDialog(false)}
              disabled={isSubmitting}
              className="flex-1 border border-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={saveProductChanges}
              disabled={isSubmitting}
              className="flex-1 bg-teal-600 text-white py-2 px-4 rounded-lg hover:bg-teal-700 disabled:opacity-50"
            >
              {isSubmitting ? (
                <div className="flex items-center justify-center">
                  <Loader2 className="animate-spin h-4 w-4 mr-2" />
                  Saving...
                </div>
              ) : (
                "Save changes"
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SupplierManagement;
