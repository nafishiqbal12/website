export type ServiceKey = 'build' | 'automate' | 'operate' | 'grow';

export type Offer = {
  id: string;
  name: string;
  service: ServiceKey;
  /** US dollars. */
  from: number;
  /** The price is final, not a starting price. */
  fixed?: boolean;
  time: string;
  /** When a client should choose it. */
  choose: string;
  result: string;
  includes: string[];
};

export const money = (amount: number) => `$${amount.toLocaleString('en-US')}`;

// Every price of one-time work comes from this list. tests/offers/market.ts shows how we set each one.
// Each service has three offers, and the first one is a small check at the same price.

export const CONTROL_CHECK: Offer = {
  id: 'control-check', name: 'Contract Control Check', service: 'build', from: 150, fixed: true, time: '3 working days',
  choose: 'You want to know your risk first',
  result: 'A report that shows who controls your contract, what each address can do, and what to fix first.',
  includes: ['Every address with power over the contract', 'What each address can do', 'What to fix first'],
};

export const OFFERS: Offer[] = [
  CONTROL_CHECK,
  {
    id: 'pipeline', name: 'Release pipeline', service: 'build', from: 800, time: '2 weeks',
    choose: 'Your releases are manual or slow',
    result: 'One app that tests, releases and rolls back from GitHub.',
    includes: ['Tests run before each release', 'A failed release goes back by itself', 'No stored cloud keys in GitHub', 'Written release and rollback steps'],
  },
  {
    id: 'cloud', name: 'Cloud foundation on AWS', service: 'build', from: 1900, time: '4 weeks',
    choose: 'You start on AWS, or nobody knows the setup',
    result: 'Network, server, access and release pipeline, all written in Terraform.',
    includes: ['Network, server and access for one app', 'The release pipeline is included', 'All of it is code that you own', 'Handover documents for your team'],
  },
  {
    id: 'automation-check', name: 'Automation Check', service: 'automate', from: 150, fixed: true, time: '3 working days',
    choose: 'You are not sure what to automate',
    result: 'A short plan for one task: what can run by itself, and what must wait for a person.',
    includes: ['A map of the task today', 'What is safe to automate', 'The limits and the approvals it needs'],
  },
  {
    id: 'automation', name: 'One automated workflow', service: 'automate', from: 550, time: '2 weeks',
    choose: 'One task takes hours every week',
    result: 'One repeated task that runs by itself, with limits and a person who approves.',
    includes: ['One task, connected to up to 3 apps', 'A person approves what matters', 'Alerts when it fails', 'A guide to run, stop and change it'],
  },
  {
    id: 'automation-system', name: 'Connected workflows', service: 'automate', from: 2100, time: '5 weeks',
    choose: 'Several tasks depend on each other',
    result: 'Up to four workflows that share data, limits and one record of every action.',
    includes: ['Up to 4 workflows', 'One log of every action', 'Tested failure cases', 'Training for your team'],
  },
  {
    id: 'release-check', name: 'Release Check', service: 'operate', from: 150, fixed: true, time: '3 working days',
    choose: 'Your last release went wrong',
    result: 'A review of your last release: what was risky, what was missing and what to change next time.',
    includes: ['The steps you really follow today', 'The risks in each step', 'What to change before the next release'],
  },
  {
    id: 'supervised-release', name: 'One supervised release', service: 'operate', from: 500, time: '1 week',
    choose: 'You have an important release soon',
    result: 'We plan one release with you, stay with it while it goes live and write the record.',
    includes: ['A release plan and a way back', 'Checks before and after', 'We are there during the release', 'A record of what changed'],
  },
  {
    id: 'operating-setup', name: 'Operating setup', service: 'operate', from: 650, time: '2 weeks',
    choose: 'Nobody knows who does what in an incident',
    result: 'Runbooks, contacts and records for one system, so your team knows what to do.',
    includes: ['Runbooks for the common problems', 'Who decides and who to call', 'Templates for releases and incidents', 'One practice run with your team'],
  },
  {
    id: 'claims-check', name: 'Claims Check', service: 'grow', from: 150, fixed: true, time: '3 working days',
    choose: 'You are not sure your message is safe',
    result: 'We compare what you say in public with what your product really does.',
    includes: ['Up to 10 public claims', 'Proof for each one, or a warning', 'A safer sentence where you need it'],
  },
  {
    id: 'guide', name: 'One guide or article', service: 'grow', from: 250, time: '1 week',
    choose: 'Users ask the same question again and again',
    result: 'One clear guide about your product, checked against the real product.',
    includes: ['About 1,000 to 1,500 words', 'We test every step ourselves', 'Two rounds of changes', 'A short version for social media'],
  },
  {
    id: 'launch-kit', name: 'Launch content kit', service: 'grow', from: 600, time: '3 weeks',
    choose: 'You launch something soon',
    result: 'The texts your users and your community team need on launch day.',
    includes: ['One launch guide', 'Answers to 15 likely questions', 'Five short updates', 'Rules for scams and urgent messages'],
  },
];

export const offersFor = (service: ServiceKey) => OFFERS.filter((offer) => offer.service === service);

export const priceText = (offer: Offer) => money(offer.from);
export const fullPrice = (offer: Offer) => `${offer.fixed ? '' : 'From '}${priceText(offer)}`;

export type Plan = {
  id: 'starter' | 'pro' | 'scale';
  name: string;
  /** US dollars a month. */
  price: number;
  /** Hours of work each month. */
  hours: number;
  audience: string;
  reply: string;
  /** The first month is refunded in full while we have used no more than these hours. */
  refundHours: number;
};

export const PLANS: Plan[] = [
  { id: 'starter', name: 'Starter', price: 150, hours: 3, audience: 'For a small project', reply: 'Reply in 2 working days', refundHours: 1 },
  { id: 'pro', name: 'Pro', price: 500, hours: 10, audience: 'For a team that releases often', reply: 'Reply in 1 working day', refundHours: 3 },
  { id: 'scale', name: 'Scale', price: 1100, hours: 25, audience: 'For a large or busy team', reply: 'Reply on the same working day', refundHours: 6 },
];

/** What happens to hours that a client does not use. The pricing page, the payments page and the terms show this text. */
export const UNUSED_HOURS = 'Your hours start again each month. Hours that you do not use do not move to the next month.';

/** The value that the contact form sends for a plan. */
export const planRequest = (plan: Plan) => `${plan.name} plan, ${money(plan.price)} a month`;
