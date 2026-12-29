import type { ServiceKey } from '../offers/offers';

export type Service = {
  name: string;
  title: string;
  lead: string;
  /** One line for the home page and the pricing page. */
  short: string;
  /** Three points for the home page. */
  points: [string, string, string];
  signs: { title: string; text: string }[];
  questions: { question: string; answer: string }[];
  guide: [string, string];
  closing: string;
};

/** The four services in the order of the website. Each one has the same parts, so none looks smaller than another. */
export const SERVICES: Record<ServiceKey, Service> = {
  build: {
    name: 'Build',
    title: 'Web3 releases that anyone on your team can run',
    lead: 'We set up your cloud, access and release pipeline. A bad version can go back, and no release waits for one person.',
    short: 'We set up your cloud, access and release pipeline.',
    points: ['Every release is tested', 'A bad version goes back', 'Your team owns the setup'],
    signs: [
      { title: 'Only one person can release', text: 'When that person is away, nothing goes out. When they leave, the knowledge leaves too.' },
      { title: 'You find problems after your users', text: 'Nothing tests the new version, so a broken page or contract call is live before you see it.' },
      { title: 'Nobody knows who has access', text: 'Old accounts and shared keys still open your cloud, your code or your contract.' },
    ],
    questions: [
      { question: 'Do we have to use AWS?', answer: 'No. The cloud foundation is for AWS, because that is what we know best. The release pipeline can also work with your current host. We check this before we give you a price.' },
      { question: 'Will our site go down during the work?', answer: 'We build the new setup next to the old one and test it first. We change your live site only after you approve the plan and the way back.' },
      { question: 'What does AWS cost on top of your price?', answer: 'You pay AWS directly, from your own account. We estimate the monthly cost before we start, and we buy nothing without your approval.' },
      { question: 'Do you audit the contract code?', answer: 'No. We check who controls a contract and how it is released. For the code itself, you need a security auditor.' },
    ],
    guide: ['Read the deployment checklist', '/blog/web3-deployment-readiness-for-growing-projects'],
    closing: 'What slows your releases down?',
  },
  automate: {
    name: 'Automate',
    title: 'Web3 workflow automation that leaves the decisions to you',
    lead: 'We take one repeated task and automate it. You decide what the automation can touch and when a person must approve.',
    short: 'We take a repeated task and automate it, with limits.',
    points: ['Your team gets its hours back', 'A person approves what matters', 'It stops safely when it fails'],
    signs: [
      { title: 'The same report every week', text: 'Someone copies numbers from several tools into one message, and small mistakes slip in.' },
      { title: 'Support answers the same questions', text: 'Your team types one answer many times a day, while the urgent message waits below it.' },
      { title: 'Alerts that nobody reads', text: 'Everything sends a message to one channel, so people stop looking at it.' },
    ],
    questions: [
      { question: 'Can the automation spend our money or sign transactions?', answer: 'Not by itself. We never give it a private key. Anything that moves money waits for a person on your team.' },
      { question: 'Do you use AI?', answer: 'Only where it helps, such as sorting messages or writing a first draft. Many tasks are safer and cheaper with simple rules.' },
      { question: 'What does it cost to run?', answer: 'That depends on the tools and on how often it runs. You pay the tools directly, and you see our estimate before we start.' },
      { question: 'What happens when it breaks?', answer: 'It stops and sends an alert. Your guide shows how to do the task by hand and how to start it again.' },
    ],
    guide: ['How to pick your first workflow', '/blog/governed-workflow-automation-for-web3-teams'],
    closing: 'Which task do you repeat every week?',
  },
  operate: {
    name: 'Operate',
    title: 'Web3 release management with a plan, a record and an owner',
    lead: 'We coordinate your releases and incidents with your team. When someone asks what changed, the answer is written down.',
    short: 'We run releases and incidents together with your team.',
    points: ['A plan before each release', 'A named person who approves', 'A record of every change'],
    signs: [
      { title: 'Release day is stressful', text: 'People write in five chats, nobody is sure who decides, and the way back is a guess.' },
      { title: 'The same incident comes back', text: 'You fixed it last month, but nobody wrote down the cause or the steps.' },
      { title: 'Nobody can say what changed', text: 'A user reports a problem, and your team needs hours to find the change behind it.' },
    ],
    questions: [
      { question: 'Are you on call day and night?', answer: 'No. We work on working days, at the reply time of your plan. For an important release, we agree on the hours before and stay with it.' },
      { question: 'Do you need full access to our systems?', answer: 'No. We use named accounts with only the permissions the work needs, and you can remove them at any time.' },
      { question: 'Who decides during a release?', answer: 'Your team does. We prepare the plan and the facts, and a person you name approves the release or the way back.' },
      { question: 'We already have engineers. Why do we need this?', answer: 'They can keep building. We take care of the plan, the checks and the record, and your engineers can take that over later.' },
    ],
    guide: ['Protect your website from attacks', '/blog/frontend-attacks-on-web3-projects'],
    closing: 'What broke in your last release?',
  },
  grow: {
    name: 'Grow',
    title: 'Web3 content that says only what your product can prove',
    lead: 'We connect your content and community work to the real state of the product, so users can check what you tell them.',
    short: 'We write and answer for your users, with facts they can check.',
    points: ['Guides that match the product', 'Clear answers for your community', 'Every claim has proof'],
    signs: [
      { title: 'Your message is ahead of the product', text: 'The website promises something that does not work yet, and users notice first.' },
      { title: 'Good work that nobody sees', text: 'You release every week, but your users hear about it only when something breaks.' },
      { title: 'Your community repeats its questions', text: 'The answers are in old chat messages, so new users ask again or ask a scammer.' },
    ],
    questions: [
      { question: 'Do you promote tokens or prices?', answer: 'No. We do not write about price, and we do not run influencer campaigns or paid crypto ads.' },
      { question: 'Do you moderate our chat all day?', answer: 'No. We write the answers and the rules, and we can answer questions within the hours of a monthly plan. Round-the-clock moderation needs a larger team.' },
      { question: 'Who checks the facts?', answer: 'We test the product ourselves and ask your engineers about the rest. Nothing goes out before a person on your team approves it.' },
      { question: 'Can you promise more users?', answer: 'No. We promise clear and correct content on time. We report what people read and ask, so you can see if it helps.' },
    ],
    guide: ['Run your community like a support desk', '/blog/community-operations-for-web3-projects'],
    closing: 'What do your users ask most?',
  },
};

export const SERVICE_KEYS = Object.keys(SERVICES) as ServiceKey[];
