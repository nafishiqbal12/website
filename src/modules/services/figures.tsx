import { useState } from 'react';

const RELEASES = {
  pipeline: {
    label: 'With a pipeline',
    steps: [['Tests', 'Passed'], ['New version starts', 'Version 13'], ['Health check', 'Failed'], ['Automatic rollback', 'Version 12 is back']],
    result: ['Your users are back on version 12', 'You fix the bug without the pressure.'],
  },
  manual: {
    label: 'By hand',
    steps: [['Upload the files', 'Done'], ['New version starts', 'Version 13'], ['Health check', 'Nobody looked'], ['Users see an error', 'Until someone fixes it']],
    result: ['Your users find the bug first', 'The old version is gone, and one person knows how it worked.'],
  },
} as const;

/** BUILD: release the same broken version in two ways. */
export function ReleaseFigure() {
  const [method, setMethod] = useState<keyof typeof RELEASES>('pipeline');
  const [released, setReleased] = useState(false);
  const { steps, result } = RELEASES[method];
  const last = steps.length - 1;
  return (
    <figure className="hx-figure hx-demo" data-state={released && method === 'manual' ? 'lost' : 'safe'}>
      <figcaption>Version 13 has a bug. Release it.</figcaption>
      <div className="hx-tabs" role="group" aria-label="Choose how to release">
        {(Object.keys(RELEASES) as (keyof typeof RELEASES)[]).map((key) => (
          <button key={key} type="button" aria-pressed={method === key} onClick={() => { setMethod(key); setReleased(false); }}>{RELEASES[key].label}</button>
        ))}
      </div>
      <ol className="hx-track">
        {steps.map(([name, outcome], index) => {
          const state = !released ? undefined : index === last ? (method === 'pipeline' ? 'good' : 'bad') : outcome === 'Failed' ? 'bad' : undefined;
          return <li key={name} data-state={state}><span>{name}</span><span>{released ? outcome : 'Waiting'}</span></li>;
        })}
      </ol>
      <button type="button" className="hx-button" onClick={() => setReleased(!released)}>{released ? 'Start again' : 'Release version 13'}</button>
      <div className="hx-verdict" role="status">
        <strong>{released ? result[0] : 'Version 12 is live and works'}</strong>
        <span>{released ? result[1] : 'What happens next depends on the method.'}</span>
      </div>
    </figure>
  );
}

const MESSAGES = [
  { text: 'Where can I read the docs?', title: 'Answered automatically', reason: 'The answer is in the approved documents.' },
  { text: 'I sent my tokens to the wrong address', title: 'A person answers', reason: 'Money is involved, so the bot collects the details and stops.' },
  { text: 'Your support asked for my seed phrase', title: 'A person answers now', reason: 'This is a scam report. The bot warns the user and alerts your team.' },
  { text: 'When will the token be listed?', title: 'A person answers', reason: 'There is no approved answer, so the bot does not guess.' },
];

/** AUTOMATE: choose a message and see who handles it. */
export function TriageFigure() {
  const [selected, setSelected] = useState(0);
  return (
    <figure className="hx-figure">
      <figcaption>Who should answer this message?</figcaption>
      <div className="hx-messages" role="group" aria-label="Choose a message">
        {MESSAGES.map((message, index) => <button key={message.text} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>{message.text}</button>)}
      </div>
      <div className="hx-verdict" role="status"><strong>{MESSAGES[selected].title}</strong><span>{MESSAGES[selected].reason}</span></div>
    </figure>
  );
}

const RECORD = [
  ['Change', 'New staking page'],
  ['Approved by', 'Your product lead'],
  ['Checked', 'Tests, preview and wallet connection'],
  ['Rollback', 'Return to the last version, 2 minutes'],
  ['Watched for', 'Failed transactions and page errors'],
  ['Open item', 'Slow page on old phones, owner: front-end team'],
];

/** OPERATE: the record that stays after a release. */
export function RecordFigure() {
  return (
    <figure className="hx-figure">
      <figcaption>A release record</figcaption>
      <dl className="hx-record">{RECORD.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
      <small>This is an example, not a real client.</small>
    </figure>
  );
}

const CLAIMS = [
  ['Our contracts are unhackable', 'A 3-of-5 multisig owns the contract. Here is the address.'],
  ['Fully audited', 'Version 1.2 was audited in May. Read the report and what changed since.'],
  ['24/7 support', 'We answer on weekdays, from 9:00 to 18:00 UTC.'],
];

/** GROW: replace claims with statements that a user can check. */
export function ClaimsFigure() {
  return (
    <figure className="hx-figure">
      <figcaption>Replace a claim with a fact</figcaption>
      <ul className="hx-claims">{CLAIMS.map(([claim, fact]) => <li key={claim}><s>{claim}</s><strong>{fact}</strong></li>)}</ul>
      <small>These are examples, not real clients.</small>
    </figure>
  );
}
