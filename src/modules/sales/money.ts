import type { ProposalItem, ProposalVersion } from '../../lib/organizations/types';

/** Reads an amount such as "1,250.50" as cents. Returns null when it is not a clear amount. */
export function parseAmount(value: string): number | null {
  const text = value.trim().replace(/^\$\s*/, '');
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(text)) return null;
  const [dollars, cents = ''] = text.replace(/,/g, '').split('.');
  const minor = Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
  return minor <= 99_999_999 ? minor : null;
}

export function formatAmount(minor: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(minor / 100);
}

export function amountInput(minor: number): string {
  return (minor / 100).toFixed(2);
}

function readMinor(snapshot: Record<string, unknown>, key: string): number | null {
  const value = snapshot[key];
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}

export const itemPrice = (item: ProposalItem) => readMinor(item.commercialSnapshot, 'price_minor');
export const proposalTotal = (version: ProposalVersion) => readMinor(version.commercialSnapshot, 'total_minor');

export function formatDay(value: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value));
}

export function isOutOfDate(version: ProposalVersion): boolean {
  return Boolean(version.validUntil && new Date(version.validUntil).getTime() <= Date.now());
}
