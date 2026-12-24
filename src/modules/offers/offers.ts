export type Offer = {
  id: string;
  name: string;
  service: 'build' | 'automate' | 'operate' | 'grow';
  /** US dollars. */
  from: number;
  monthly?: boolean;
  /** Our estimate of the work, for planning only. */
  hours: number;
  time: string;
  result: string;
};

// Every price on the website comes from this list. Each one is the hours x $25. The hours are not shown to clients.

export const CONTROL_CHECK: Offer = {
  id: 'control-check',
  name: 'Contract Control Check',
  service: 'build',
  from: 150,
  hours: 6,
  time: '3 working days',
  result: 'A report that shows who controls your contract, what each address can do, and what to fix first.',
};

export const OFFERS: Offer[] = [
  CONTROL_CHECK,
  { id: 'pipeline', name: 'Release pipeline', service: 'build', from: 600, hours: 24, time: '2 weeks', result: 'One app that tests, releases and rolls back from GitHub.' },
  { id: 'cloud', name: 'Cloud foundation on AWS', service: 'build', from: 1200, hours: 48, time: '4 weeks', result: 'Network, server, access and release pipeline, all written in Terraform.' },
  { id: 'automation', name: 'One automated workflow', service: 'automate', from: 350, hours: 14, time: '2 weeks', result: 'One repeated task that runs by itself, with limits and a person who approves.' },
  { id: 'release-support', name: 'Release support', service: 'operate', from: 250, monthly: true, hours: 10, time: 'Each month', result: 'Up to 10 hours of releases, checks and records with your team.' },
  { id: 'growth', name: 'Content and community', service: 'grow', from: 250, monthly: true, hours: 10, time: 'Each month', result: 'Up to 10 hours of guides, updates and community answers. An optional extra.' },
];

export function priceText(offer: Offer) {
  return `$${offer.from.toLocaleString('en-US')}${offer.monthly ? ' a month' : ''}`;
}
