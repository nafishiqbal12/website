import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type BaseFieldProps = {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
};

type TextFieldProps = BaseFieldProps & InputHTMLAttributes<HTMLInputElement>;

type TextAreaFieldProps = BaseFieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>;

function FieldShell({
  label,
  hint,
  error,
  className,
  children,
}: BaseFieldProps & { children: React.ReactNode }) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-2 block font-semibold">{label}</span>
      {children}
      {error ? (
        <span className="mt-2 block font-medium text-risk">{error}</span>
      ) : hint ? (
        <span className="mt-2 block text-[0.9375rem] text-soft">{hint}</span>
      ) : null}
    </label>
  );
}

const baseInputClass =
  'bw-focus block w-full min-h-12 rounded-md border-[1.5px] border-ink bg-sheet px-3.5 py-2.5 text-base placeholder:text-soft';

export function TextField({ label, hint, error, className, ...props }: TextFieldProps) {
  return (
    <FieldShell label={label} hint={hint} error={error} className={className}>
      <input className={baseInputClass} {...props} />
    </FieldShell>
  );
}

export function TextAreaField({ label, hint, error, className, rows = 4, ...props }: TextAreaFieldProps) {
  return (
    <FieldShell label={label} hint={hint} error={error} className={className}>
      <textarea className={baseInputClass} rows={rows} {...props} />
    </FieldShell>
  );
}

export function SelectField({ label, hint, error, className, children, ...props }: BaseFieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <FieldShell label={label} hint={hint} error={error} className={className}>
      <select className={baseInputClass} {...props}>{children}</select>
    </FieldShell>
  );
}
