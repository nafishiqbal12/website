import { ACCOUNTS_OPEN, CONTACT_EMAIL } from '../../config/site.js';
import { OFFERS, PLANS, priceText, UNUSED_HOURS } from '../offers/offers';

export type DocBlock =
  | { type: 'text'; heading?: string; text: string }
  | { type: 'list'; heading: string; items: string[] }
  | { type: 'steps'; heading: string; items: { title: string; text: string }[] }
  | { type: 'table'; heading: string; columns: string[]; rows: string[][] }
  | { type: 'note'; title: string; text: string }
  | { type: 'questions'; items: { question: string; answer: string }[] }
  | { type: 'links'; heading: string; paths: string[] }
  | { type: 'action'; label: string; target: string };

export type DocGroup = 'Start here' | 'Tools' | 'Services' | 'Your workspace' | 'Help';

const CONTACT_US = CONTACT_EMAIL ? `write to ${CONTACT_EMAIL}` : 'use the contact page';

/** Blocks and rows that only make sense while client accounts are open. */
const withAccounts = <T,>(...items: T[]): T[] => (ACCOUNTS_OPEN ? items : []);
const withoutAccounts = <T,>(...items: T[]): T[] => (ACCOUNTS_OPEN ? [] : items);

const [STARTER, PRO, SCALE] = PLANS;

/** The refund and plan rules. The payments page and the terms show the same text. */
const REFUNDS: DocBlock[] = [
  {
    type: 'table',
    heading: 'Money back',
    columns: ['You bought', 'When you get your money back'],
    rows: [
      ['A monthly plan', `Ask within 7 days of your first payment. You get a full refund if we used no more than ${STARTER.refundHours} hour on Starter, ${PRO.refundHours} on Pro or ${SCALE.refundHours} on Scale. If we used more, you get back the hours that are left.`],
      ['A project', 'You pay 30% in advance. If you do not like the work of the first 7 days, tell us and we refund that advance.'],
      ['A Contract Control Check', 'If the report does not show who controls your contract, we refund the full $150. The other checks follow the rule for projects.'],
    ],
  },
  { type: 'text', heading: 'Limits of the plan refund', text: `It covers the first month only, and each company can use it once. One hour is worth the plan price divided by its hours. For example, if we used 4 of the ${PRO.hours} hours on Pro, you get back ${PRO.hours - 4} hours, which is $${((PRO.price / PRO.hours) * (PRO.hours - 4)).toFixed(0)}.` },
  { type: 'text', heading: 'Hours you do not use', text: UNUSED_HOURS },
  { type: 'text', heading: 'Cancel a plan', text: 'You can cancel at any time. You do not pay for the next month.' },
];

export type DocPage = {
  path: string;
  title: string;
  /** Shorter name for the sidebar. */
  navTitle?: string;
  summary: string;
  group: DocGroup;
  pillar?: 'BUILD' | 'AUTOMATE' | 'OPERATE' | 'GROW';
  blocks: DocBlock[];
};

export const DOC_GROUPS: DocGroup[] = ['Start here', 'Tools', 'Services', ...withAccounts<DocGroup>('Your workspace'), 'Help'];

type ServiceInput = {
  path: string;
  title: string;
  pillar: NonNullable<DocPage['pillar']>;
  summary: string;
  audience: string;
  workflow: string[];
  inputs: string[];
  deliverables: string[];
  exclusions: string[];
  acceptance: string;
  after: string;
};

function servicePage(service: ServiceInput): DocPage {
  return {
    path: service.path,
    title: service.title,
    summary: service.summary,
    group: 'Services',
    pillar: service.pillar,
    blocks: [
      { type: 'text', heading: 'Who it is for', text: service.audience },
      { type: 'list', heading: 'What you get', items: service.deliverables },
      { type: 'steps', heading: 'How the work runs', items: service.workflow.map((step) => { const [title, text] = step.split(': '); return { title, text }; }) },
      { type: 'list', heading: 'What we need from you', items: service.inputs },
      { type: 'list', heading: 'What is not included', items: service.exclusions },
      { type: 'text', heading: 'When the work is done', text: service.acceptance },
      { type: 'text', heading: 'After handover', text: service.after },
      { type: 'action', label: 'Discuss this service', target: '/contact' },
    ],
  };
}

export const DOC_PAGES: DocPage[] = [
  ...withoutAccounts<DocPage>({
    path: '/docs/getting-started',
    title: 'Getting started',
    summary: 'Send a request, read the proposal and decide. You do not need an account.',
    group: 'Start here',
    blocks: [
      {
        type: 'steps',
        heading: 'Start a project',
        items: [
          { title: 'Send a request', text: 'Open the contact page and tell us what you are building, in a few lines.' },
          { title: 'Answer our questions', text: 'We write to your email. Often one or two emails are enough.' },
          { title: 'Review the proposal', text: 'It has the scope, a price for each service and the total. No payment is due before you accept it.' },
          { title: 'Accept the agreement', text: 'It has the payment schedule and the other terms.' },
        ],
      },
      { type: 'action', label: 'Send a request', target: '/contact' },
      { type: 'note', title: 'Not sure where to begin?', text: 'Scan your contract first. It is free, and it shows who controls the contract.' },
      { type: 'links', heading: 'Read next', paths: ['/docs/lifecycle', '/docs/client-guide', '/docs/services'] },
    ],
  }),
  ...withAccounts<DocPage>({
    path: '/docs/getting-started',
    title: 'Getting started',
    summary: 'Create an account, set up a project and request your first service.',
    group: 'Start here',
    blocks: [
      {
        type: 'steps',
        heading: 'Set up your workspace',
        items: [
          { title: 'Create an account', text: 'Select Log in, then Create an account. Then enter your name, email and a password of at least 8 characters. If you get a verification email, open its link before you log in.' },
          { title: 'Create an organization', text: 'Your dashboard asks for this first. Use your company or project name. You become its owner.' },
          { title: 'Create a project', text: 'Open Projects and fill in the Create project form. The slug is a short name in lowercase, such as northstar-launch.' },
          { title: 'Request a service', text: 'Open the project, choose a service and select Request service.' },
          { title: 'Review the proposal', text: 'We study your request and prepare a proposal. No payment is due before you accept it.' },
        ],
      },
      { type: 'note', title: 'Not sure which service fits?', text: 'You do not need an account to ask. Send us your project context from the contact page.' },
      { type: 'links', heading: 'Read next', paths: ['/docs/lifecycle', '/docs/client-guide', '/docs/services'] },
    ],
  }),
  {
    path: '/docs/lifecycle',
    title: 'How a project works',
    summary: 'The five phases of a project, from first request to handover.',
    group: 'Start here',
    blocks: [
      {
        type: 'steps',
        heading: 'The five phases',
        items: [
          { title: 'Understand', text: 'You share your goals, systems and limits. We agree on the scope and on how we will both know the work is done.' },
          { title: 'Agree', text: 'We send a proposal. After you accept it, we record the agreement and arrange payment.' },
          { title: 'Build', text: 'We start once the project is activated. We do the agreed work and record the evidence for each acceptance point.' },
          { title: 'Release and observe', text: 'We check the environments and the rollback plan, then release. We watch the result for 30 calendar days and fix what we find within the agreed scope.' },
          { title: 'Hand over', text: 'You get the documentation, access and a list of known limits. Your team can run the system without us.' },
        ],
      },
      {
        type: 'table',
        heading: 'What each step does and does not mean',
        columns: ['Step', 'It means', 'It does not mean'],
        rows: [
          ['Service requested', 'You want to discuss it', 'You have bought it'],
          ['Proposal accepted', 'You agree to the scope and terms', 'Payment is complete'],
          ['Payment recorded', 'The agreed amount arrived', 'Work has started'],
          ['Project activated', 'Work can start', 'A release date is guaranteed'],
        ],
      },
      { type: 'note', title: 'About the 30-day observation', text: 'It is a period of checks after a release. It is not an uptime promise or 24/7 support.' },
      { type: 'text', heading: 'Support after handover', text: 'Ongoing service is optional. It has its own scope, price and agreement.' },
    ],
  },
  {
    path: '/docs/client-guide',
    title: 'What we need from you',
    summary: 'Prepare these items and your project can start with fewer delays.',
    group: 'Start here',
    blocks: [
      {
        type: 'list',
        heading: 'Before the first call',
        items: [
          'What you are building and which networks you use',
          'The problem you want to solve, with a recent example',
          'Your current repositories, hosting and deployment steps',
          'Dates, budget limits and rules we must respect',
        ],
      },
      {
        type: 'list',
        heading: 'Before work starts',
        items: [
          'One person who can approve the scope',
          'One person who can approve a release or a rollback',
          'Access through named accounts, with only the permissions we need',
          'The acceptance points you will use to check the work',
        ],
      },
      { type: 'note', title: 'Never send us a private key or seed phrase', text: 'We do not need them for any service. Share other credentials only through the method we agree on, never by email or chat.' },
      { type: 'text', heading: 'If something blocks the work', text: 'We record the blocker, name who owns it and agree on the next step with you. If it changes the scope, we update the proposal first.' },
    ],
  },
  {
    path: '/docs/scanner',
    title: 'Contract scanner',
    summary: 'Check who controls a smart contract on Base. It is free and needs no wallet.',
    group: 'Tools',
    blocks: [
      { type: 'action', label: 'Open the scanner', target: '/scan' },
      {
        type: 'steps',
        heading: 'Scan a contract',
        items: [
          { title: 'Copy the contract address', text: 'It starts with 0x and has 40 more characters.' },
          { title: 'Paste it and select Scan contract', text: 'The scanner reads public data from the Base network.' },
          { title: 'Read the high findings first', text: 'They are at the top of the result.' },
          { title: 'Share the result', text: 'Copy the page link. It runs a fresh scan each time someone opens it.' },
        ],
      },
      {
        type: 'table',
        heading: 'What the result means',
        columns: ['Finding', 'Why it matters'],
        rows: [
          ['One wallet is the owner', 'One stolen key gives an attacker every owner power.'],
          ['Multisig owner', 'Several people must sign. Check that they are different people.'],
          ['Another contract is the owner', 'It may be a timelock or a governor. Check who controls that contract.'],
          ['The code can probably be changed', 'The contract uses a proxy. An upgrade can replace all its logic.'],
          ['Uses role-based access', 'Several accounts may hold power. The scanner does not list them.'],
          ['The contract is paused', 'Some functions are blocked right now.'],
        ],
      },
      {
        type: 'list',
        heading: 'What it cannot tell you',
        items: [
          'Whether the code has bugs. This is not a security audit.',
          'Whether a custom upgrade method exists. It checks the common proxy types only.',
          'Whether the source code is verified. Use the BaseScan link in the result.',
          'Anything about contracts on other networks. Only Base is supported.',
        ],
      },
      { type: 'text', heading: 'Limits', text: 'We set no limit on scans. The scanner uses free public Base nodes, and they can slow you down if you scan very often. If a scan does not finish, wait a minute, then try again.' },
      { type: 'note', title: 'The scanner never asks for your wallet', text: 'It does not need a wallet connection, a signature, a private key or a seed phrase. If a page with our name asks for one, close it.' },
    ],
  },
  servicePage({
    path: '/docs/services/build/delivery-infrastructure-foundation',
    title: 'Delivery Infrastructure Foundation',
    pillar: 'BUILD',
    summary: 'A clear technical base: environments, access and ownership that your team understands.',
    audience: 'Teams that are not sure which environments they have, who can reach them, or who owns the infrastructure.',
    workflow: ['Discover: We learn your goals and current setup.', 'Review: We check environments, providers, repositories and access.', 'Plan: We write the target architecture and the steps to reach it.', 'Implement: We make the changes you approved.', 'Document: We record the setup and check that it is ready for a release.'],
    inputs: ['Your technical requirements', 'Access to repositories and cloud accounts', 'A list of your environments', 'A person who can approve architecture and access'],
    deliverables: ['An architecture baseline', 'An access and security baseline', 'A scope and implementation plan', 'Handover documents for the agreed scope'],
    exclusions: ['A guarantee of uptime or security', 'New cloud or software purchases without your approval', 'Day-to-day operations'],
    acceptance: 'You have the approved baseline, the access review is complete, and the known limits are written down.',
    after: 'Your team owns the setup. You can add an OPERATE service separately.',
  }),
  servicePage({
    path: '/docs/services/build/cicd-hardening-release-workflow',
    title: 'CI/CD Hardening and Release Workflow',
    pillar: 'BUILD',
    summary: 'Releases that are tested, repeatable and possible to roll back.',
    audience: 'Teams whose releases are manual, fragile or hard to trace.',
    workflow: ['Discover: We map your current pipeline.', 'Analyze: We find where releases fail or skip checks.', 'Plan: We agree on the changes and the release rules.', 'Implement: We change the pipeline and test it.', 'Hand over: We document the release and rollback steps.'],
    inputs: ['Access to repositories and the CI/CD system', 'Your deployment environments and recent release history', 'Your current rollback method, if you have one', 'A person who can approve releases'],
    deliverables: ['A pipeline review', 'The approved pipeline changes', 'A documented deployment workflow', 'Test evidence and rollback steps'],
    exclusions: ['A guarantee that every deployment succeeds', 'Production changes without your approval', 'A fixed choice of provider'],
    acceptance: 'The pipeline passes the agreed checks, and the release and rollback steps are documented.',
    after: 'Your team runs the pipeline. Maintenance needs a separate scope.',
  }),
  servicePage({
    path: '/docs/services/automate/automation-workflow-foundation',
    title: 'Automation Workflow Foundation',
    pillar: 'AUTOMATE',
    summary: 'Automation for one repeated workflow, with clear limits and human approval.',
    audience: 'Teams that spend too much time on reports, triage or other routine work.',
    workflow: ['Map: We write down the workflow and where it fails today.', 'Set limits: We agree on the data, tools and permissions it can use.', 'Design approvals: We decide which actions need a person.', 'Implement: We build the workflow and test its failure cases.', 'Hand over: We document how to run, stop and change it.'],
    inputs: ['A description of one workflow, with examples of failures', 'The systems and APIs it touches', 'Rules for sensitive data', 'A person who can approve high-impact actions'],
    deliverables: ['A workflow map', 'Written limits for data, tools and permissions', 'An approval design', 'The agreed implementation and its operating guide'],
    exclusions: ['Agents with unlimited access', 'Production changes without human approval', 'A promise about one AI model or provider'],
    acceptance: 'The workflow passes the agreed test cases, keeps an audit record and stops safely when something fails.',
    after: 'Your team gets the prompts, rules and operating guide. Ongoing operation is a separate service.',
  }),
  servicePage({
    path: '/docs/services/operate/managed-release-operations',
    title: 'Managed Release Operations',
    pillar: 'OPERATE',
    summary: 'We coordinate your releases and follow your runbooks, within an agreed scope.',
    audience: 'Teams that have a working system and need help with releases, changes and incidents.',
    workflow: ['Assess: We review the system, its health and its runbooks.', 'Agree: We define the coverage, contacts and limits.', 'Check readiness: We confirm access and escalation paths.', 'Operate: We run the agreed releases and runbooks.', 'Report: We record changes and incidents, and review them with you.'],
    inputs: ['Access to the system, with only the permissions we need', 'Your deployment steps and runbooks', 'Your monitoring setup', 'Contacts for incidents and approvals'],
    deliverables: ['A written operating scope', 'Release and change records', 'Incident coordination within the scope', 'Updated operating documents'],
    exclusions: ['24/7 coverage, unless your agreement says so', 'A guarantee of uptime', 'Systems outside the agreed scope'],
    acceptance: 'The agreed releases and runbooks have records, and open items have an owner.',
    after: 'You can end or renew the service under your agreement. The records stay with you.',
  }),
  servicePage({
    path: '/docs/services/grow/technical-readiness-trust-systems',
    title: 'Technical Readiness and Trust Systems',
    pillar: 'GROW',
    summary: 'Content and community work that is based on what your product can really do.',
    audience: 'Teams whose public message is ahead of, or behind, the state of the product.',
    workflow: ['Review: We check how ready the product is.', 'Map: We look at your content and community workflow.', 'Design: We connect user feedback to the delivery team.', 'Implement: We do the agreed advisory or setup work.', 'Hand over: We leave the workflow and the open items with you.'],
    inputs: ['Your product status and evidence for it', 'Your content and community workflow', 'The feedback you want to collect', 'A person who can approve public statements'],
    deliverables: ['Readiness findings', 'A content or trust workflow', 'A plan to bring community feedback to delivery', 'Documentation for the agreed work'],
    exclusions: ['Token promotion', 'Influencer campaigns or paid crypto ads', 'A guarantee of users or funding'],
    acceptance: 'You have the findings and the workflow, and your team can use them.',
    after: 'Your team runs the workflow. Recurring work needs a separate scope.',
  }),
  ...withAccounts<DocPage>({
    path: '/docs/account',
    title: 'Account and team',
    summary: 'Manage your login, your organization and the people in it.',
    group: 'Your workspace',
    blocks: [
      { type: 'text', heading: 'How the workspace is organized', text: 'An organization is your company space. It holds your team and your projects. People outside it cannot see them.' },
      {
        type: 'table',
        heading: 'Organization roles',
        columns: ['Role', 'Can do'],
        rows: [
          ['Owner', 'Everything an admin can do, plus proposals, agreements and other commercial decisions. Each organization has one owner.'],
          ['Admin', 'Invite people, manage members, and create or edit projects.'],
          ['Member', 'See the organization, and work in the projects they are added to.'],
        ],
      },
      {
        type: 'steps',
        heading: 'Invite a teammate',
        items: [
          { title: 'Open your organization', text: 'Select Organizations, then your organization, then Invitations.' },
          { title: 'Enter their email and role', text: 'They must use the same email for their account. An invitation lasts 7 days.' },
          { title: 'Tell us about the invitation', text: 'The workspace does not email invitations yet. Contact us and we will help your teammate join.' },
        ],
      },
      { type: 'text', heading: 'Reset your password', text: 'Select the reset link on the login page and enter your email. Open the link we send to set a new password.' },
    ],
  }),
  ...withAccounts<DocPage>({
    path: '/docs/projects',
    title: 'Projects',
    summary: 'Create a project, request services and follow the delivery.',
    group: 'Your workspace',
    blocks: [
      {
        type: 'steps',
        heading: 'Create a project',
        items: [
          { title: 'Open Projects', text: 'You must be an owner or admin of the organization.' },
          { title: 'Fill in the form', text: 'Add a name, a slug and a short description. A slug uses lowercase letters, numbers and hyphens.' },
          { title: 'Request a service', text: 'Open the project, choose a service and select Request service.' },
        ],
      },
      {
        type: 'table',
        heading: 'What your project card tells you',
        columns: ['Next action', 'What to do'],
        rows: [
          ['Select services', 'Open the project and request a service.'],
          ['Proposal pending', 'Nothing. We are preparing your proposal.'],
          ['Review proposal', 'Open the proposal and accept it, or tell us what to change.'],
          ['Payment preparing', 'Nothing. We are preparing the payment.'],
          ['Pay Now', 'Open the project and complete the payment.'],
          ['View delivery status', 'Open the project to follow the work.'],
        ],
      },
      {
        type: 'table',
        heading: 'Project roles',
        columns: ['Role', 'Purpose'],
        rows: [
          ['Project manager', 'Manages the people and services in the project.'],
          ['Contributor', 'Works on the project.'],
          ['Viewer', 'Follows the project.'],
        ],
      },
    ],
  }),
  ...withAccounts<DocPage>({
    path: '/docs/payments',
    title: 'Pricing and payments',
    summary: 'You pay the amount in your accepted proposal. There is no charge for a request.',
    group: 'Your workspace',
    blocks: [
      { type: 'text', heading: 'How we price work', text: 'You can choose a monthly plan with a number of hours, or one-time work with one price. The pricing page has both. Your proposal has the final price for your scope.' },
      {
        type: 'steps',
        heading: 'From proposal to start',
        items: [
          { title: 'Accept the proposal', text: 'It shows a price for each service and the total. Only the organization owner can accept it.' },
          { title: 'Accept the agreement', text: 'It has the payment schedule and the other terms. Read it in your project before you accept it.' },
          { title: 'Pay the agreed amount', text: 'Your project shows a payment when it is ready. The payments together are never higher than the total you accepted.' },
          { title: 'Wait for confirmation', text: 'We match the payment to your project. Then we activate the work.' },
        ],
      },
      ...REFUNDS,
      { type: 'text', heading: 'Taxes', text: 'They are in your agreement. Read it before you accept, and ask us if anything is unclear.' },
      { type: 'note', title: 'Check before you pay', text: `We never ask for payment to a personal wallet by chat or direct message. If you get such a message, ${CONTACT_US}.` },
    ],
  }),
  ...withoutAccounts<DocPage>({
    path: '/docs/payments',
    title: 'Pricing and payments',
    summary: 'You pay the amount in your accepted proposal. There is no charge for a request.',
    group: 'Help',
    blocks: [
      { type: 'text', heading: 'How we price work', text: 'You can choose a monthly plan with a number of hours, or one-time work with one price. The pricing page has both. Your proposal has the final price for your scope.' },
      {
        type: 'steps',
        heading: 'From proposal to start',
        items: [
          { title: 'Accept the proposal', text: 'It shows a price for each service and the total. Reply to our email to accept it.' },
          { title: 'Accept the agreement', text: 'It has the payment schedule, the payment method and the other terms.' },
          { title: 'Pay the invoice', text: 'We send it to the email in your agreement. A plan is one invoice each month. For a project, the invoices together are never higher than the total you accepted.' },
          { title: 'Wait for confirmation', text: 'We tell you when the payment arrives. Then we start the work.' },
        ],
      },
      ...REFUNDS,
      { type: 'text', heading: 'Taxes', text: 'They are in your agreement. Read it before you accept, and ask us if anything is unclear.' },
      { type: 'note', title: 'Check before you pay', text: `We never ask for payment to a personal wallet by chat or direct message. If you get such a message, or if payment details change, ${CONTACT_US} before you pay.` },
    ],
  }),
  {
    path: '/docs/security',
    title: 'Security',
    summary: 'How we limit access to your data, and how you can protect your project.',
    group: 'Help',
    blocks: [
      {
        type: 'list',
        heading: 'What we do',
        items: [
          ...withAccounts('Each organization is separate. The database checks membership on every request.'),
          ...withAccounts('Automated tests check that one organization cannot read or change the data of another.'),
          ...withAccounts('Important changes to members and projects are kept in an audit record.'),
          ...withoutAccounts('We ask for access through named accounts, with only the permissions the work needs.', 'We never ask for a private key or seed phrase.'),
          'Secret keys stay on the server and are never sent to your browser.',
          'The contract scanner only reads public blockchain data.',
        ],
      },
      {
        type: 'list',
        heading: 'What you can do',
        items: [
          ...withAccounts('Use a password that you do not use anywhere else.'),
          ...withAccounts('Give the admin role only to people who need it.'),
          ...withAccounts('Remove a teammate from the organization when they leave.'),
          'Keep contract ownership in a multisig, not in one wallet.',
          ...withoutAccounts('Remove our access when a project ends.', 'Check the sender before you open a link or pay an invoice.'),
        ],
      },
      { type: 'note', title: 'Report a security problem', text: `Please ${CONTACT_US} and tell us how to reproduce it. Please do not test on accounts or data that are not yours.` },
      { type: 'text', heading: 'Limits', text: 'No system is free of risk. We do not hold a security certification, and this page is not a security guarantee.' },
    ],
  },
  {
    path: '/docs/faq',
    title: 'Frequently asked questions',
    navTitle: 'FAQ',
    summary: 'Short answers to the questions we expect most.',
    group: 'Help',
    blocks: [
      {
        type: 'questions',
        items: [
          { question: 'Do I pay when I request a service?', answer: 'No. A request starts a discussion. You pay only after you accept a proposal.' },
          { question: 'How much does a project cost?', answer: `Every service starts with a $150 check. Larger jobs start at ${priceText(OFFERS.find((offer) => offer.id === 'guide')!)}, and monthly plans start at $${STARTER.price}. See the pricing page for the full list.` },
          { question: 'Can I get my money back?', answer: 'Yes. Your first month on a plan has a 7-day money-back guarantee. The pricing and payments page has the exact rules.' },
          { question: 'Does work start as soon as I pay?', answer: 'Not immediately. We first confirm the payment and check that we have the access and approvals we need.' },
          { question: 'Do you offer 24/7 support or an uptime guarantee?', answer: 'Not by default. Coverage and response times apply only if your agreement includes them.' },
          { question: 'Can your automation change my production system by itself?', answer: 'No. A person approves high-impact actions, and each workflow has written limits.' },
          { question: 'Do you need my private key?', answer: 'No. Never send a private key or seed phrase to us or to anyone who claims to be us.' },
          { question: 'Is the contract scanner a security audit?', answer: 'No. It checks who controls a contract. It does not look for bugs in the code.' },
          { question: 'Do you promote tokens?', answer: 'No. GROW covers technical readiness, content and community workflows. It does not include token promotion or paid crypto ads.' },
        ],
      },
    ],
  },
  {
    path: '/docs/troubleshooting',
    title: 'Troubleshooting',
    summary: ACCOUNTS_OPEN ? 'Fix common problems with login, projects, payments and the scanner.' : 'Fix common problems with the contract scanner.',
    group: 'Help',
    blocks: [
      ...withAccounts<DocBlock>({
        type: 'table',
        heading: 'Login and workspace',
        columns: ['Problem', 'What to try'],
        rows: [
          ['I cannot log in', 'Check that you opened the verification email. If you forgot the password, reset it from the login page.'],
          ['The password reset page asks for a recovery link', 'Open the page from the newest reset email. Older links stop working.'],
          ['I cannot create a project', 'Ask the owner or an admin of the organization. Members cannot create projects.'],
          ['My project slug is refused', 'Use lowercase letters, numbers and single hyphens, such as northstar-launch.'],
          ['I cannot see an organization', 'Ask its owner whether your membership is active, and check which email you logged in with.'],
        ],
      }),

      {
        type: 'table',
        heading: 'Contract scanner',
        columns: ['Message', 'What to try'],
        rows: [
          ['Enter a valid address', 'Copy the full address again. It has 0x and 40 characters.'],
          ['This is a wallet, not a contract', 'Check that the contract is on Base. The same address can be empty on another network.'],
          ['We could not read the Base network', 'The public nodes are busy, or your network blocks them. Wait a minute, then try again.'],
        ],
      },
      { type: 'text', heading: 'I paid but my project did not change', text: 'Do not pay again. Email us the project name, the date and the amount, without card details.' },
      { type: 'list', heading: 'When you contact us, include', items: ['The page you were on and what you expected', 'The exact error message', 'The time it happened, with your time zone', 'A screenshot, with private data hidden'] },
      { type: 'action', label: 'Contact us', target: '/contact' },
    ],
  },
  {
    path: '/docs/privacy',
    title: 'Privacy policy',
    navTitle: 'Privacy',
    summary: 'What we store, why we need it, and how to have it deleted. Last updated 29 December 2026.',
    group: 'Help',
    blocks: [
      {
        type: 'table',
        heading: 'What we store',
        columns: ['When you', 'We store', 'Why'],
        rows: [
          ...withAccounts(['Create an account', 'Your email, a protected form of your password, and the profile details you add', 'To log you in']),
          ...withAccounts(['Use the workspace', 'Your organization, projects, service requests, proposals, agreements, and a record of important changes', 'To do the work and to show who changed what']),
          ['Pay', 'The amount, currency, status and payment reference', 'To match the payment to your project'],
          ['Send a form', 'Your IP address, for a short time and in memory only', 'To limit how often one person can send it'],
          ['Send a request or email us', 'Your name, email address, the service you choose and your message', 'To answer you'],
          ['See a page crash', 'The error message, the page address and your browser version', 'To fix it'],
        ],
      },
      { type: 'text', heading: 'Contract scans', text: 'Your browser reads the Base network directly. We do not receive or save the address you scan. The address becomes part of the page link, so you can share the result.' },
      { type: 'text', heading: 'Cookies', text: ACCOUNTS_OPEN ? 'We use cookies only to keep you logged in. This website has no advertising or analytics trackers.' : 'We do not set cookies. This website has no advertising or analytics trackers.' },
      {
        type: 'list',
        heading: 'Who else handles your data',
        items: [
          ...withAccounts('Supabase runs our database and login.'),
          ...withAccounts('Polar handles payments. We never see or store your full card number.'),
          'Cloudflare delivers the website. It can see your IP address in its logs.',
          ...(CONTACT_EMAIL ? ['Cloudflare forwards the emails you send us, and Google (Gmail) stores them.'] : []),
          'Telegram delivers your request, and any crash report, to our team chat.',
          'When you scan a contract, a public Base node receives the contract address and your IP address. The nodes are run by Base, PublicNode and 1RPC.',
        ],
      },
      { type: 'text', heading: 'What we do not do', text: 'We do not sell your data. We share it with others only when they provide a service listed above, when you ask us to, or when the law requires it.' },
      { type: 'text', heading: 'How long we keep it', text: ACCOUNTS_OPEN ? 'We keep account and project data while you have an account. We may keep payment and agreement records for longer when tax or other laws require it.' : 'We keep a request while we discuss it and for up to 12 months after our last message. We may keep payment and agreement records for longer when tax or other laws require it.' },
      { type: 'text', heading: 'Your choices', text: `You can ask us for a copy of your data, a correction or a deletion. To ask, ${CONTACT_US} and give the email address you used with us.` },
      { type: 'text', heading: 'Children', text: 'Our services are for businesses and adults. Do not send us a request if you are under 18.' },
      { type: 'text', heading: 'Changes', text: 'If we change this policy, we update the date at the top of this page.' },
    ],
  },
  {
    path: '/docs/terms',
    title: 'Terms of use',
    navTitle: 'Terms',
    summary: 'The rules for this website, the scanner and refunds. Last updated 29 December 2026.',
    group: 'Help',
    blocks: [
      { type: 'note', title: 'Paid work has its own agreement', text: 'These terms cover the website and the scanner. If you buy a service, the agreement that you accept for it comes first where the two differ.' },
      ...withAccounts<DocBlock>({ type: 'text', heading: 'Your account', text: 'Give correct details and keep your password private. You are responsible for what happens in your account. Tell us quickly if someone else gets into it.' }),
      {
        type: 'list',
        heading: 'You must not',
        items: [
          'Try to reach data or accounts that are not yours.',
          'Overload the website or get around the scan limit.',
          'Upload private keys, seed phrases, or data you have no right to share.',
          'Use our services for anything illegal.',
        ],
      },
      { type: 'text', heading: 'The contract scanner', text: 'The scanner reads public data and reports what it finds at that moment. It is not a security audit, financial advice or a recommendation to use a contract. It can miss risks. Check important results yourself.' },
      { type: 'text', heading: 'Prices and payments', text: 'A request is free. You pay only the amounts in an agreement that you accepted.' },
      ...REFUNDS,
      { type: 'text', heading: 'Our content', text: 'You can read, link to and quote our guides with a link to the source. Do not copy a full guide or the website design without permission.' },
      { type: 'text', heading: 'Availability', text: 'We work to keep the website running, but we do not promise that it is always available or free of errors.' },
      { type: 'text', heading: 'Our responsibility', text: 'As far as the law allows, we are not responsible for losses that come from using the free parts of this website, including the scanner. Nothing here limits rights that the law does not let us limit.' },
      ...withAccounts<DocBlock>({ type: 'text', heading: 'Closing an account', text: 'You can ask us to close your account at any time. We can suspend an account that breaks these terms.' }),
      { type: 'text', heading: 'Changes and questions', text: `If we change these terms, we update the date at the top of this page. For questions, ${CONTACT_US}.` },
    ],
  },
];

export const DOCS_HOME = {
  path: '/docs',
  title: 'ControlKept documentation',
  summary: ACCOUNTS_OPEN ? 'Learn how to work with us, use your workspace and check a smart contract.' : 'Learn how to work with us and check a smart contract.',
};

export const SERVICES_HOME = {
  path: '/docs/services',
  title: 'Services',
  summary: 'Five services in four areas. Choose one, or combine them in one project.',
};

export const PILLARS = [
  { code: 'BUILD', path: '/docs/services/build', summary: 'Infrastructure and release pipelines' },
  { code: 'AUTOMATE', path: '/docs/services/automate', summary: 'Automation with human approval' },
  { code: 'OPERATE', path: '/docs/services/operate', summary: 'Release and operations support' },
  { code: 'GROW', path: '/docs/services/grow', summary: 'Technical readiness and trust' },
] as const;

/** Addresses of pages that were merged. Old links keep working. */
export const DOC_ALIASES: Record<string, string> = {
  '/docs/platform': ACCOUNTS_OPEN ? '/docs/account' : '/docs/getting-started',
  '/docs/how-it-works': '/docs/lifecycle',
};

export type ResolvedDoc =
  | { kind: 'home'; path: string; title: string; summary: string }
  | { kind: 'services'; path: string; title: string; summary: string; pillar?: DocPage['pillar'] }
  | { kind: 'page'; path: string; title: string; summary: string; page: DocPage }
  | { kind: 'missing'; path: string; title: string; summary: string };

export function resolveDoc(requestedPath: string): ResolvedDoc {
  const path = DOC_ALIASES[requestedPath] ?? requestedPath;
  if (path === DOCS_HOME.path) return { kind: 'home', ...DOCS_HOME };
  if (path === SERVICES_HOME.path) return { kind: 'services', ...SERVICES_HOME };
  const pillar = PILLARS.find((item) => item.path === path);
  if (pillar) return { kind: 'services', path, title: `${pillar.code} services`, summary: `${pillar.summary}.`, pillar: pillar.code };
  const page = DOC_PAGES.find((item) => item.path === path);
  if (page) return { kind: 'page', path, title: page.title, summary: page.summary, page };
  return { kind: 'missing', path, title: 'Page not found', summary: 'This documentation page does not exist. Search the docs or choose a page from the menu.' };
}

function blockText(block: DocBlock): string {
  switch (block.type) {
    case 'text': return `${block.heading ?? ''} ${block.text}`;
    case 'list': return `${block.heading} ${block.items.join(' ')}`;
    case 'steps': return `${block.heading} ${block.items.map((item) => `${item.title} ${item.text}`).join(' ')}`;
    case 'table': return `${block.heading} ${block.rows.flat().join(' ')}`;
    case 'note': return `${block.title} ${block.text}`;
    case 'questions': return block.items.map((item) => `${item.question} ${item.answer}`).join(' ');
    default: return '';
  }
}

const SEARCH_INDEX = DOC_PAGES.map((page) => ({
  page,
  title: `${page.title} ${page.pillar ?? ''}`.toLowerCase(),
  summary: page.summary.toLowerCase(),
  body: page.blocks.map(blockText).join(' ').toLowerCase(),
}));

/** Every word must match. Matches in a title come first, then in a summary, then in the text. */
export function searchDocs(query: string): DocPage[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return SEARCH_INDEX
    .map((entry) => ({
      page: entry.page,
      matches: words.every((word) => entry.title.includes(word) || entry.summary.includes(word) || entry.body.includes(word)),
      score: words.reduce((total, word) => total + (entry.title.includes(word) ? 10 : 0) + (entry.summary.includes(word) ? 3 : 0) + (entry.body.includes(word) ? 1 : 0), 0),
    }))
    .filter((entry) => entry.matches)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.page);
}
