import type { ComponentProps, AriaAttributes, ReactNode } from "react";
import { cn } from "./cn";

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function ValidationError({ id, message }: { id: string; message: string }) {
  return <p id={id} role="alert" className="text-sm text-red-700">{message}</p>;
}

export function Field({ id, label, hint, error, children }: FieldProps & { children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="text-sm text-slate-600">{hint}</p>}
      {error && <ValidationError id={`${id}-error`} message={error} />}
    </div>
  );
}

function controlProps(
  { id, label, hint, error, className, ...props }: FieldProps & AriaAttributes & { className?: string },
) {
  const ids = [
    ...(props["aria-describedby"]?.split(/\s+/) ?? []),
    hint && `${id}-hint`,
    error && `${id}-error`,
  ].filter(Boolean);

  return {
    field: { id, label, hint, error },
    control: {
      ...props, id,
      "aria-invalid": error ? true : props["aria-invalid"],
      "aria-describedby": [...new Set(ids)].join(" ") || undefined,
      className: cn(
        "block min-h-11 w-full min-w-0 rounded-lg border border-slate-500 bg-white px-3 py-2 placeholder:text-slate-500",
        "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600 aria-invalid:border-red-700",
        className,
      ),
    },
  };
}

export function Input(props: FieldProps & ComponentProps<"input">) {
  const { field, control } = controlProps(props);
  return <Field {...field}><input {...control} /></Field>;
}

export function TextArea(props: FieldProps & ComponentProps<"textarea">) {
  const { field, control } = controlProps(props);
  return <Field {...field}><textarea rows={4} {...control} /></Field>;
}

export function Select(props: FieldProps & ComponentProps<"select">) {
  const { field, control } = controlProps(props);
  return <Field {...field}><select {...control} /></Field>;
}
