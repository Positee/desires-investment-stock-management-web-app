import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description: string;
  actions?: ReactNode;
};

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-heading text-3xl text-brand-espresso">{title}</h1>
        <p className="mt-1 text-brand-brown">{description}</p>
      </div>
      {actions}
    </header>
  );
}
