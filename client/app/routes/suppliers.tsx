import type { Route } from "./+types/products";
import SupplierManagement from "../pages/supplierManagement";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Product Management - Inventory System" },
    { name: "description", content: "Manage your product inventory" },
  ];
}

export default function Products() {
  return <SupplierManagement />;
}
