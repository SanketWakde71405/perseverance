import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("dashboard", "routes/dashboard.tsx"),
  route("products", "routes/products.tsx"),
  route("suppliers", "routes/suppliers.tsx"),
  route("transactions", "routes/transactions.tsx"),
  route("loginSignupForm", "routes/loginSignupForm.tsx"),
  route("onboarding", "routes/onboarding.tsx"),
  route("profile", "routes/profilePage.tsx"),
] satisfies RouteConfig;
