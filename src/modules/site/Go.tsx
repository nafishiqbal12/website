import type { MouseEvent, ReactNode } from 'react';

export type Navigate = (target: string) => void;

type GoProps = { to: string; onNavigate: Navigate; className?: string; current?: boolean; children: ReactNode };

/** A real link that changes the page without a reload. New tabs still work. */
export function Go({ to, onNavigate, className, current, children }: GoProps) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onNavigate(to);
  };
  return <a href={to} onClick={follow} className={className} aria-current={current ? 'page' : undefined}>{children}</a>;
}
