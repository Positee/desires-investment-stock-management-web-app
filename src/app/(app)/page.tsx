import Link from "next/link";
import { Factory, Package, Receipt, ShoppingCart, Truck, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentUser } from "@/lib/session";
import { DashboardTasks } from "./dashboard-tasks";
import { getTasksForUser } from "./tasks/queries";

export const instant = false;

const quickActions = [
  {
    label: "New sale",
    description: "Sell to a customer and print a receipt.",
    href: "/sales/new",
    icon: ShoppingCart,
  },
  {
    label: "Record purchase",
    description: "Add stock received from a supplier.",
    href: "/purchases/new",
    icon: Truck,
  },
  {
    label: "Add product",
    description: "Create a new product with its prices.",
    href: "/products/new",
    icon: Package,
  },
  {
    label: "Add customer",
    description: "Save a new customer's details.",
    href: "/customers/new",
    icon: Users,
  },
  {
    label: "Record expense",
    description: "Log fuel, carriage, repairs, salaries or other costs.",
    href: "/expenses/new",
    icon: Receipt,
  },
  {
    label: "Suppliers",
    description: "View supplier purchases, sales and balances.",
    href: "/suppliers",
    icon: Factory,
  },
];

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const firstName = user.name.split(" ")[0];
  const tasks = await getTasksForUser(user.id);

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="What would you like to do today?"
      />

      <div className="grid items-start gap-10 lg:grid-cols-[1fr_auto]">
        <section aria-labelledby="quick-actions-heading">
          <h2
            id="quick-actions-heading"
            className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase"
          >
            Quick actions
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {quickActions.map(({ label, description, href, icon: Icon }) => (
              <li key={label}>
                <Link
                  href={href}
                  className="flex h-full items-start gap-4 rounded-3xl border border-brand-espresso/10 bg-surface-white p-5 transition-colors hover:border-brand-orange focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-orange">
                    <Icon className="size-6 text-brand-black" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-medium text-brand-espresso">{label}</span>
                    <span className="mt-1 block text-sm text-brand-brown">{description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <DashboardTasks initialTasks={tasks} />
      </div>
    </div>
  );
}
