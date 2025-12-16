import type { Route } from "./+types/home";
import InventoryLanding from "~/pages/homePage";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Dashboard - Inventory Management" },
    { name: "description", content: "Dashboard overview of your inventory" },
  ];
}

export default function Home() {
  return <InventoryLanding />;
}
