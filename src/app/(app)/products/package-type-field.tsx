import { CreatableSelectField } from "@/components/ui/creatable-select-field";
import { formatPackageType } from "@/lib/products";
import { createPackageType } from "./actions";

type PackageTypeFieldProps = {
  id: string;
  packageTypes: string[];
  value: string;
  onChange: (packageType: string) => void;
  error?: string;
  isLocked?: boolean;
};

export function PackageTypeField({ id, packageTypes, value, onChange, error, isLocked }: PackageTypeFieldProps) {
  const options = !value || packageTypes.includes(value) ? packageTypes : [...packageTypes, value].sort();

  async function create(name: string) {
    const result = await createPackageType({ name });
    if (!result.ok) return result.fieldErrors?.name ?? result.error;
    onChange(result.data.name);
  }

  return (
    <CreatableSelectField
      id={id}
      label="Sold per"
      value={value}
      onChange={onChange}
      itemName="package type"
      newItemHint="Type the name for one, like tray."
      onCreate={create}
      isRequired
      error={error}
      disabled={isLocked}
      hint={isLocked ? "Locked because this product has stock or has been bought or sold." : undefined}
    >
      <option value="" disabled>
        Choose a package
      </option>
      {options.map((type) => (
        <option key={type} value={type}>
          {formatPackageType(type)}
        </option>
      ))}
    </CreatableSelectField>
  );
}
