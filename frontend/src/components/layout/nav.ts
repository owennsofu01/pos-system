import { Screen } from "../../utils/roles";

export const NAV_ITEMS: Array<{ screen: Screen; path: string; label: string; short: string }> = [
  { screen: "pos", path: "/pos", label: "New sale", short: "Sale" },
  { screen: "transactions", path: "/transactions", label: "Transactions", short: "History" },
  { screen: "customers", path: "/customers", label: "Customers", short: "Customers" },
  { screen: "products", path: "/products", label: "Products", short: "Products" },
  { screen: "cashup", path: "/cash-up", label: "Cash up", short: "Cash up" },
  { screen: "inventory", path: "/inventory", label: "Inventory", short: "Stock" },
  { screen: "dashboard", path: "/dashboard", label: "Dashboard", short: "Dashboard" },
  { screen: "analytics", path: "/analytics", label: "Analytics", short: "Analytics" },
  { screen: "reports", path: "/reports", label: "Reports", short: "Reports" },
  { screen: "messages", path: "/messages", label: "Messages", short: "Messages" },
  { screen: "assistant", path: "/ask", label: "Ask AI", short: "Ask AI" },
  { screen: "activity", path: "/activity", label: "Activity", short: "Activity" },
  { screen: "settings", path: "/settings", label: "Settings", short: "Settings" }
];
