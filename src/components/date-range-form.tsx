import Form from "next/form";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { businessToday } from "@/lib/dates";
import type { ReportRange } from "@/lib/reports";

type DateRangeFormProps = { action: string; range: ReportRange; submitLabel: string };

export function DateRangeForm({ action, range, submitLabel }: DateRangeFormProps) {
  return (
    <Form action={action} scroll={false} className="flex flex-wrap items-start gap-4 print:hidden">
      <TextField
        key={`from-${range.from}`}
        id="range-from"
        name="from"
        label="From"
        type="date"
        max={businessToday()}
        defaultValue={range.from}
      />
      <TextField
        key={`to-${range.to}`}
        id="range-to"
        name="to"
        label="To"
        type="date"
        max={businessToday()}
        defaultValue={range.to}
      />
      <Button type="submit" variant="secondary" className="h-14">
        {submitLabel}
      </Button>
    </Form>
  );
}
