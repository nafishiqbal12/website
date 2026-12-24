import { Card } from './Card';

export function LoadingState({ label = 'Loading content…' }: { label?: string }) {
  return (
    <Card>
      <div className="animate-pulse space-y-3" aria-live="polite" aria-busy="true">
        <div className="h-3 w-28 rounded bg-panel" />
        <div className="h-6 w-2/3 rounded bg-panel" />
        <div className="h-4 w-full rounded bg-panel" />
      </div>
      <p className="mt-4 text-sm">{label}</p>
    </Card>
  );
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <Card>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm">{message}</p>
    </Card>
  );
}

export function ErrorState({ title, message }: { title: string; message: string }) {
  return (
    <Card className="border-risk bg-red-50">
      <h3 className="text-lg font-semibold text-risk">{title}</h3>
      <p className="mt-2 text-sm text-risk">{message}</p>
    </Card>
  );
}
