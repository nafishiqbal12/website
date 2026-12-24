import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type AlertProps = {
  title: string;
  children: ReactNode;
  tone?: 'info' | 'success' | 'warning' | 'danger';
  className?: string;
};

const toneClass = {
  info: 'border-brand bg-calm',
  success: 'border-brand bg-calm',
  warning: 'border-amber-600 bg-amber-50',
  danger: 'border-risk bg-red-50',
} as const;

export function Alert({ title, children, tone = 'info', className }: AlertProps) {
  return (
    <div className={cn('rounded-md border px-4 py-3', toneClass[tone], className)} role="status" aria-live="polite">
      <p className="font-semibold mb-1">{title}</p>
      <div className="leading-7">{children}</div>
    </div>
  );
}
