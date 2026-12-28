import {
  ChartColumn,
  Factory,
  LayoutDashboard,
  Package,
  Receipt,
  ScrollText,
  Settings,
  ShoppingCart,
  Truck,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavLink = {
  label: string;
  href: string;
};

export type NavItem =
  | (NavLink & { icon: LucideIcon; children?: never })
  | { label: string; icon: LucideIcon; children: NavLink[]; href?: never };

export const mainNavItems: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  {
    label: "Sales",
    icon: ShoppingCart,
    children: [
      { label: "New sale", href: "/sales/new" },
      { label: "Sales history", href: "/sales" },
    ],
  },
  {
    label: "Purchases",
    icon: Truck,
    children: [
      { label: "Record purchase", href: "/purchases/new" },
      { label: "Purchase history", href: "/purchases" },
    ],
  },
  {
    label: "Products",
    icon: Package,
    children: [
      { label: "All products", href: "/products" },
      { label: "Inventory", href: "/products/inventory" },
    ],
  },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "Suppliers", href: "/suppliers", icon: Factory },
  { label: "Expenses", href: "/expenses", icon: Receipt },
];

export const superAdminNavItems: NavItem[] = [
  {
    label: "Reports",
    icon: ChartColumn,
    children: [
      { label: "Sales", href: "/reports/sales" },
      { label: "Purchases", href: "/reports/purchases" },
      { label: "Stock", href: "/reports/stock" },
      { label: "Profitability", href: "/reports/profitability" },
      { label: "Expenses", href: "/reports/expenses" },
      { label: "Staff list", href: "/reports/staff" },
    ],
  },
  { label: "Audit log", href: "/audit", icon: ScrollText },
  { label: "Settings", href: "/settings/company", icon: Settings },
  {
    label: "Staff",
    icon: UserCog,
    children: [
      { label: "Staff records", href: "/staff" },
      { label: "User accounts", href: "/staff/accounts" },
    ],
  },
];
