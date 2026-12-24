import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type BadgeProps = {
  children: ReactNode;
  tone?: 'default' | 'info' | 'success' | 'warning' | 'danger';
  className?: string;
};

const toneClass = {
  default: 'bg-panel',
  info: 'bg-calm',
  success: 'bg-button text-white',
  warning: 'bg-amber-200',
  danger: 'bg-risk text-white',
} as const;

/** Database values such as PROJECT_MANAGER become "Project manager". */
function readable(value: ReactNode) {
  if (typeof value !== 'string' || !/^[A-Z]{2,}(_[A-Z]+)*$/.test(value)) return value;
  return value[0] + value.slice(1).toLowerCase().replace(/_/g, ' ');
}

export function Badge({ children, tone = 'default', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-2.5 py-1 text-sm font-semibold',
        toneClass[tone],
        className,
      )}
    >
      {readable(children)}
    </span>
  );
}
