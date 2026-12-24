import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type PageShellProps = {
  children: ReactNode;
  className?: string;
};

export function PageShell({ children, className }: PageShellProps) {
  return (
    <div className={cn('pb-24 pt-8 sm:pt-12', className)}>{children}</div>
  );
}
