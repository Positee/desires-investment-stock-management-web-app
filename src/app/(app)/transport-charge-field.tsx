import { Plus } from "lucide-react";
import { TextField } from "@/components/ui/text-field";
import { parseNairaToKobo } from "@/lib/money";
import { TRANSPORT_RATE_PROBLEM } from "@/lib/transport";

const linkButtonClasses =
  "self-start rounded-md text-sm font-medium text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange";

type TransportChargeFieldProps = {
  id: string;
  rate: string | null;
  onChange: (rate: string | null) => void;
  serverError?: string;
};

export function TransportChargeField({ id, rate, onChange, serverError }: TransportChargeFieldProps) {
  if (rate === null) {
    return (
      <button type="button" onClick={() => onChange("")} className={`inline-flex items-center gap-2 ${linkButtonClasses}`}>
        <Plus className="size-4" aria-hidden />
        Add transport charge
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:max-w-sm">
      <TextField
        id={id}
        label="Transport charge per item"
        inputMode="decimal"
        placeholder="0.00"
        startAdornment="₦"
        autoFocus
        value={rate}
        onChange={(event) => onChange(event.target.value)}
        error={rate.trim() && !parseNairaToKobo(rate) ? TRANSPORT_RATE_PROBLEM : serverError}
      />
      <button type="button" onClick={() => onChange(null)} className={linkButtonClasses}>
        Remove transport charge
      </button>
    </div>
  );
}
