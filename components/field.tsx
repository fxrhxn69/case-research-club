import type { FormState } from "@/lib/form";

type Props = {
  name: string; label: string; state?: FormState; hint?: string; type?: string; required?: boolean; rows?: number;
  options?: { value: string; label: string }[]; defaultValue?: string; autoComplete?: string; maxLength?: number; min?: string;
};
/** Labelled input, textarea (rows) or select (options), with linked hint and error. */
export function Field({ name, label, state, hint, rows, options, defaultValue, required, ...rest }: Props) {
  const error = state?.errors?.[name];
  const described = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ") || undefined;
  const p = {
    id: name, name, required, defaultValue: state?.values?.[name] ?? defaultValue,
    "aria-invalid": error ? true : undefined, "aria-describedby": described, ...rest,
  };
  return (
    <div className="field">
      <label htmlFor={name}>{label}{!required && <span> (optional)</span>}</label>
      {hint && <p id={`${name}-hint`} className="hint">{hint}</p>}
      {options ? (
        <select {...p} key={p.defaultValue}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      ) : rows ? <textarea {...p} rows={rows} /> : <input {...p} />}
      {error && <p id={`${name}-error`} className="error">{error}</p>}
    </div>
  );
}
