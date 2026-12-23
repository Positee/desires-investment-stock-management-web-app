import Link from "next/link";

type PaginationNavProps = {
  label: string;
  basePath: string;
  page: number;
  pageCount: number;
  query?: Record<string, string>;
};

const pageLinkClasses =
  "rounded-full border border-brand-espresso/20 px-4 py-2 hover:border-brand-espresso/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange";

export function PaginationNav({ label, basePath, page, pageCount, query }: PaginationNavProps) {
  if (pageCount <= 1) return null;

  const pageHref = (targetPage: number) =>
    `${basePath}?${new URLSearchParams({ ...query, page: String(targetPage) })}`;

  return (
    <nav aria-label={label} className="flex items-center justify-between text-sm">
      <p className="text-brand-brown">
        Page {page} of {pageCount}
      </p>
      <div className="flex gap-2 print:hidden">
        {page > 1 && (
          <Link href={pageHref(page - 1)} className={pageLinkClasses}>
            Previous
          </Link>
        )}
        {page < pageCount && (
          <Link href={pageHref(page + 1)} className={pageLinkClasses}>
            Next
          </Link>
        )}
      </div>
    </nav>
  );
}

export function parsePageParam(value: string | string[] | undefined) {
  return Math.max(1, Number.parseInt(String(value ?? "1"), 10) || 1);
}
