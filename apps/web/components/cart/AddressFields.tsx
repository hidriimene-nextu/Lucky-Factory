/**
 * Shared address field set (Full name, Address, City, Postal code, Country)
 * used for both the shipping address and, when it differs, the billing
 * address (screen 06 "Payment" of the UX mockup).
 */
import { Input } from "@lf/ui/components/Input";

export interface AddressValue {
  fullName: string;
  line1: string;
  city: string;
  postalCode: string;
  country: string;
}

export const DEFAULT_ADDRESS: AddressValue = {
  fullName: "",
  line1: "",
  city: "",
  postalCode: "",
  country: "FR",
};

/** Shipping destinations supported by the shop (English labels). */
export const SHIPPING_COUNTRIES: ReadonlyArray<{ code: string; label: string }> = [
  { code: "FR", label: "France" },
  { code: "BE", label: "Belgium" },
  { code: "DE", label: "Germany" },
  { code: "IT", label: "Italy" },
  { code: "ES", label: "Spain" },
  { code: "NL", label: "Netherlands" },
  { code: "LU", label: "Luxembourg" },
];

export interface AddressFieldsProps {
  idPrefix: string;
  value: AddressValue;
  onChange: (next: AddressValue) => void;
}

export function AddressFields({ idPrefix, value, onChange }: AddressFieldsProps) {
  const set = <K extends keyof AddressValue>(key: K, v: AddressValue[K]) => onChange({ ...value, [key]: v });

  return (
    <div className="grid gap-4">
      <Input
        label="Full name"
        id={`${idPrefix}-fullName`}
        name={`${idPrefix}-fullName`}
        autoComplete="name"
        required
        value={value.fullName}
        onChange={(e) => set("fullName", e.target.value)}
      />
      <Input
        label="Address"
        id={`${idPrefix}-line1`}
        name={`${idPrefix}-line1`}
        autoComplete="address-line1"
        required
        value={value.line1}
        onChange={(e) => set("line1", e.target.value)}
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="City"
          id={`${idPrefix}-city`}
          name={`${idPrefix}-city`}
          autoComplete="address-level2"
          required
          value={value.city}
          onChange={(e) => set("city", e.target.value)}
        />
        <Input
          label="Postal code"
          id={`${idPrefix}-postalCode`}
          name={`${idPrefix}-postalCode`}
          autoComplete="postal-code"
          required
          value={value.postalCode}
          onChange={(e) => set("postalCode", e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5 font-body">
        <label
          htmlFor={`${idPrefix}-country`}
          className="text-xs font-medium uppercase tracking-[0.14em] text-denim/80"
        >
          Country
        </label>
        <select
          id={`${idPrefix}-country`}
          name={`${idPrefix}-country`}
          autoComplete="country"
          required
          value={value.country}
          onChange={(e) => set("country", e.target.value)}
          className="h-12 rounded-full border border-argent bg-white/80 px-5 text-sm text-denim shadow-soft transition-all duration-200 hover:border-lilas focus-visible:border-lilas-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilas-deep"
        >
          {SHIPPING_COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default AddressFields;
