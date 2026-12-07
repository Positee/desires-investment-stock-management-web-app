import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-brand-espresso/20 px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-orange">
        <Icon className="size-7 text-brand-black" aria-hidden />
      </span>
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-sm text-brand-brown">{description}</p>
      </div>
      {action}
    </div>
  );
}
