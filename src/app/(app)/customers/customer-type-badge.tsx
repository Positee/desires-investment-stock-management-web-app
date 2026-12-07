import { CUSTOMER_TYPE_LABELS, type CustomerType } from "@/lib/customers";

const typeClasses: Record<CustomerType, string> = {
  priority: "bg-brand-orange text-brand-black",
  regular: "bg-brand-espresso/10 text-brand-espresso",
  occasional: "border border-brand-espresso/20 text-brand-brown",
};

export function CustomerTypeBadge({ customerType }: { customerType: CustomerType }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${typeClasses[customerType]}`}
    >
      {CUSTOMER_TYPE_LABELS[customerType]}
    </span>
  );
}
