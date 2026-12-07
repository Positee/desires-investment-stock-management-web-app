import { LoaderCircle } from "lucide-react";

export default function Loading() {
  return (
    <div role="status" className="flex items-center gap-3 py-10 text-brand-brown">
      <LoaderCircle className="size-5 animate-spin" aria-hidden />
      Loading…
    </div>
  );
}
