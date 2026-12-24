import { useState } from 'react';
import { FileCode2, KeyRound, Timer, Users, Wallet } from 'lucide-react';

type Setup = 'wallet' | 'multisig' | 'timelock';

const SETUPS: Record<Setup, { label: string; keys: number; needed: number; owner: string }> = {
  wallet: { label: 'One wallet', keys: 1, needed: 1, owner: 'Owner: one wallet' },
  multisig: { label: 'Multisig', keys: 3, needed: 2, owner: 'Owner: 2 of 3 people' },
  timelock: { label: 'Multisig + timelock', keys: 3, needed: 2, owner: 'Owner: 2 of 3 people, after 48 hours' },
};

function verdict(setup: Setup, stolen: number): { title: string; text: string } {
  const { needed } = SETUPS[setup];
  if (stolen < needed) {
    if (setup === 'wallet') return { title: 'One key controls everything', text: 'Take the key and see what happens.' };
    if (stolen === 0) return { title: 'Two keys must sign', text: 'Take one key. Then take another.' };
    return { title: 'Still in your control', text: 'One key is not enough. You have time to replace it.' };
  }
  if (setup === 'timelock') return { title: 'Your users get 48 hours', text: 'The attacker can start a change, but everyone sees it before it takes effect.' };
  return { title: 'The attacker controls the contract', text: setup === 'wallet' ? 'It took one stolen key.' : 'It took two stolen keys.' };
}

/** A small model of contract ownership. Visitors take keys and see who ends up in control. */
export function ControlDemo() {
  const [setup, setSetup] = useState<Setup>('wallet');
  const [stolen, setStolen] = useState<number[]>([]);
  const { keys, needed, owner } = SETUPS[setup];
  const lost = stolen.length >= needed;
  const state = !lost ? 'safe' : setup === 'timelock' ? 'warned' : 'lost';
  const result = verdict(setup, stolen.length);
  const positions = keys === 1 ? [50] : [16.67, 50, 83.33];

  const choose = (next: Setup) => {
    setSetup(next);
    setStolen([]);
  };
  const toggle = (key: number) => setStolen((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));

  return (
    <figure className="hx-demo" data-state={state}>
      <figcaption>Who can change this contract?</figcaption>
      <div className="hx-tabs" role="group" aria-label="Choose who owns the contract">
        {(Object.keys(SETUPS) as Setup[]).map((item) => (
          <button key={item} type="button" aria-pressed={setup === item} onClick={() => choose(item)}>{SETUPS[item].label}</button>
        ))}
      </div>

      <div className="hx-chain">
        <div className="hx-node hx-contract"><FileCode2 size={22} aria-hidden="true" /><span>Your contract</span></div>
        <div className="hx-link" data-hot={lost && setup !== 'timelock'} aria-hidden="true">{setup === 'timelock' ? <Timer size={20} /> : null}</div>
        <div className="hx-node hx-owner">{keys === 1 ? <Wallet size={20} aria-hidden="true" /> : <Users size={20} aria-hidden="true" />}<span>{owner}</span></div>
        <svg className="hx-wires" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
          {positions.map((x, index) => <path key={x} d={`M50 0V20H${x}V40`} data-hot={stolen.includes(index)} />)}
        </svg>
        <div className="hx-keys" data-count={keys}>
          {positions.map((x, index) => {
            const taken = stolen.includes(index);
            return (
              <button key={x} type="button" aria-pressed={taken} onClick={() => toggle(index)}>
                <KeyRound size={22} aria-hidden="true" />
                <span>{keys === 1 ? 'The key' : `Key ${index + 1}`}</span>
                <small>{taken ? 'Stolen' : 'Take it'}</small>
              </button>
            );
          })}
        </div>
      </div>

      <div className="hx-verdict" role="status"><strong>{result.title}</strong><span>{result.text}</span></div>
    </figure>
  );
}
