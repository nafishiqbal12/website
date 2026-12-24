import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

type ButtonProps = {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  full?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>;

const variantClass: Record<Variant, string> = {
  primary:
    'bg-button text-white hover:bg-ink',
  secondary:
    'bg-panel hover:bg-hover',
  outline:
    'border-[1.5px] border-ink hover:bg-hover',
  ghost: 'hover:bg-hover',
};

const sizeClass: Record<Size, string> = {
  sm: 'min-h-10 px-3.5 py-2 text-[0.9375rem]',
  md: 'min-h-12 px-5 py-2.5 text-base',
  lg: 'min-h-[3.25rem] px-6 py-3 text-base',
};

export function Button({
  children,
  className,
  variant = 'primary',
  size = 'md',
  full = false,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors',
        'bw-focus',
        'disabled:pointer-events-none disabled:opacity-60',
        variantClass[variant],
        sizeClass[size],
        full && 'w-full',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
