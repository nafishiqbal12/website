import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type ContainerProps = {
  children: ReactNode;
  className?: string;
  narrow?: boolean;
};

export function Container({ children, className, narrow = false }: ContainerProps) {
  return (
    <div
      className={cn(
        'mx-auto w-[calc(100%-2.5rem)]',
        narrow ? 'max-w-4xl' : 'max-w-[76rem]',
        className,
      )}
    >
      {children}
    </div>
  );
}
