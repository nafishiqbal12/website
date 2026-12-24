import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type CardProps = {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  onClick?: () => void;
};

export function Card({ children, className, interactive = false, onClick }: CardProps) {
  return (
    <article
      onClick={onClick}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (event) => { if (event.key === 'Enter' && event.target === event.currentTarget) onClick(); } : undefined}
      className={cn(
        'rounded-lg border border-line bg-sheet p-6',
        interactive && 'bw-focus transition-colors hover:border-ink',
        className,
      )}
    >
      {children}
    </article>
  );
}
