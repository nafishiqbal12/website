import { describe, expect, it } from 'vitest';
import { amountInput, formatAmount, isOutOfDate, itemPrice, parseAmount, proposalTotal } from '../../src/modules/sales/money';
import type { ProposalItem, ProposalVersion } from '../../src/lib/organizations/types';

describe('money', () => {
  it('reads clear amounts exactly, in cents', () => {
    expect(parseAmount('2,500.00')).toBe(250_000);
    expect(parseAmount(' $1250.5 ')).toBe(125_050);
    expect(parseAmount('0.29')).toBe(29);
    expect(parseAmount('1,234,567.89')).toBe(null);
    expect(parseAmount('999,999.99')).toBe(99_999_999);
  });
  it('refuses amounts that could be misread', () => {
    for (const value of ['', 'abc', '-5', '1.234', '1,50', '12,34.00', '1e5', '10 000', '1.500,00']) expect(parseAmount(value), value).toBeNull();
  });
  it('formats amounts and keeps them the same through the input field', () => {
    expect(formatAmount(250_000)).toBe('$2,500.00');
    for (const minor of [1, 29, 125_050, 99_999_999]) expect(parseAmount(amountInput(minor))).toBe(minor);
  });
  it('never guesses a missing or strange price', () => {
    const total = (value: unknown) => proposalTotal({ commercialSnapshot: { total_minor: value } } as unknown as ProposalVersion);
    expect(total(5000)).toBe(5000);
    for (const value of [undefined, null, '5000', 1.5, -1]) expect(total(value)).toBeNull();
    expect(itemPrice({ commercialSnapshot: {} } as ProposalItem)).toBeNull();
  });
  it('knows when an offer has ended', () => {
    expect(isOutOfDate({ validUntil: '2020-01-01T00:00:00Z' } as ProposalVersion)).toBe(true);
    expect(isOutOfDate({ validUntil: null } as ProposalVersion)).toBe(false);
  });
});
