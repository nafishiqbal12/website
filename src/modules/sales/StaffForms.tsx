import { useState, type FormEvent, type ReactNode } from 'react';
import { Button, TextAreaField, TextField } from '../../components/ui';
import type { PaymentScheduleType } from '../../lib/organizations/types';
import { amountInput, formatAmount, parseAmount } from './money';

export type PricedService = { id: string; name: string; detail: string };

function StaffForm({ title, hint, onSubmit, children }: { title: string; hint: string; onSubmit: () => void; children: ReactNode }) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };
  return (
    <form onSubmit={submit} noValidate className="rounded-xl bg-slate-950/50 p-5" aria-label={title}>
      <p className="text-sm font-medium text-amber-100">Staff only</p>
      <h3 className="mt-1 text-lg font-semibold text-slate-50">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-slate-400">{hint}</p>
      <div className="mt-5 space-y-5">{children}</div>
    </form>
  );
}

export type ProposalInput = { prices: { serviceId: string; priceMinor: number }[]; totalMinor: number; notes: string; validUntil: string };

export function ProposalForm({ services, saving, onSubmit }: { services: PricedService[]; saving: boolean; onSubmit: (input: ProposalInput) => void }) {
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [days, setDays] = useState('14');
  const [tried, setTried] = useState(false);

  const parsed = services.map((service) => ({ serviceId: service.id, priceMinor: parseAmount(prices[service.id] ?? '') }));
  const total = parsed.reduce((sum, item) => sum + (item.priceMinor ?? 0), 0);
  const dayCount = Number(days);
  const daysValid = Number.isInteger(dayCount) && dayCount >= 1 && dayCount <= 90;

  const submit = () => {
    setTried(true);
    if (parsed.some((item) => item.priceMinor === null) || total < 50 || !daysValid || !notes.trim()) return;
    onSubmit({
      prices: parsed as ProposalInput['prices'],
      totalMinor: total,
      notes: notes.trim(),
      validUntil: new Date(Date.now() + dayCount * 86_400_000).toISOString(),
    });
  };

  return (
    <StaffForm title="Prepare a proposal" hint="Set a one-time price for each requested service. The customer sees these prices." onSubmit={submit}>
      {services.map((service) => (
        <TextField
          key={service.id}
          label={`${service.name} (USD)`}
          hint={service.detail}
          inputMode="decimal"
          placeholder="2,500.00"
          value={prices[service.id] ?? ''}
          onChange={(event) => setPrices((current) => ({ ...current, [service.id]: event.target.value }))}
          error={tried && parseAmount(prices[service.id] ?? '') === null ? 'Enter an amount such as 2,500.00.' : undefined}
        />
      ))}
      <TextAreaField
        label="What is included"
        rows={5}
        maxLength={5000}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        error={tried && !notes.trim() ? 'Describe the work and the result.' : undefined}
      />
      <TextField label="Valid for (days)" inputMode="numeric" value={days} onChange={(event) => setDays(event.target.value)} error={tried && !daysValid ? 'Enter a number from 1 to 90.' : undefined} />
      <p className="text-lg text-slate-100">Total: <strong className="tabular-nums">{formatAmount(total)}</strong></p>
      {tried && total < 50 ? <p className="text-sm text-rose-300">The total must be at least $0.50.</p> : null}
      <Button type="submit" disabled={saving}>{saving ? 'Sending…' : 'Send proposal'}</Button>
    </StaffForm>
  );
}

export function AgreementForm({ saving, onSubmit }: { saving: boolean; onSubmit: (terms: string) => void }) {
  const [terms, setTerms] = useState('');
  const [tried, setTried] = useState(false);
  const valid = terms.trim().length >= 40;
  return (
    <StaffForm
      title="Send the agreement"
      hint="Paste the full terms. Include the payment schedule, refunds, cancellation, acceptance and support."
      onSubmit={() => { setTried(true); if (valid) onSubmit(terms.trim()); }}
    >
      <TextAreaField label="Agreement terms" rows={12} maxLength={60000} value={terms} onChange={(event) => setTerms(event.target.value)} error={tried && !valid ? 'Write the full terms before you send them.' : undefined} />
      <Button type="submit" disabled={saving}>{saving ? 'Sending…' : 'Send agreement'}</Button>
    </StaffForm>
  );
}

export type PaymentInput = { amountMinor: number; scheduleType: PaymentScheduleType; dueAt: string | null };

export function PaymentForm({ remaining, total, saving, onSubmit }: { remaining: number; total: number; saving: boolean; onSubmit: (input: PaymentInput) => void }) {
  const [amount, setAmount] = useState(amountInput(remaining));
  const [due, setDue] = useState('');
  const [tried, setTried] = useState(false);
  const minor = parseAmount(amount);
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  const amountError = minor === null || minor < 50
    ? 'Enter an amount of at least 0.50.'
    : minor > remaining ? `The most you can request is ${formatAmount(remaining)}.` : undefined;
  const dueError = due && due < today ? 'Choose today or a later date.' : undefined;

  const submit = () => {
    setTried(true);
    if (minor === null || amountError || dueError) return;
    onSubmit({
      amountMinor: minor,
      scheduleType: minor === total ? 'UPFRONT' : remaining === total ? 'DEPOSIT' : 'MILESTONE',
      dueAt: due ? new Date(`${due}T23:59:59`).toISOString() : null,
    });
  };

  return (
    <StaffForm title="Request a payment" hint={`${formatAmount(remaining)} of ${formatAmount(total)} is not requested yet. Enter a smaller amount to split the payment.`} onSubmit={submit}>
      <TextField label="Amount (USD)" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} error={tried ? amountError : undefined} />
      <TextField label="Due date (optional)" type="date" min={today} value={due} onChange={(event) => setDue(event.target.value)} error={tried ? dueError : undefined} />
      <Button type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create payment request'}</Button>
    </StaffForm>
  );
}
