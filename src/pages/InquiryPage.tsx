import { useState, type FormEvent } from 'react';
import { SelectField, TextAreaField, TextField } from '../components/ui';
import { CONTACT_EMAIL } from '../config/site.js';
import { sendForm } from '../lib/forms';
import { OFFERS, offersFor, PLANS, planRequest } from '../modules/offers/offers';
import { SERVICE_KEYS, SERVICES } from '../modules/services/services';
import { Go, type Navigate } from '../modules/site/Go';

const NEXT = [
  ['We read it and ask questions', 'Often one or two emails are enough to understand the problem.'],
  ['We send a proposal', 'It has the scope and the price. For a plan, we agree on the first task.'],
  ['You decide', 'Nothing starts, and nothing is due, before you accept.'],
];

const EMPTY = { name: '', email: '', service: '', details: '', website: '' };

export default function InquiryPage({ search = '', onNavigate }: { search?: string; onNavigate: Navigate }) {
  const [fields, setFields] = useState(() => {
    const params = new URLSearchParams(search);
    const plan = PLANS.find((item) => item.id === params.get('plan'));
    const offer = OFFERS.find((item) => item.id === params.get('service'));
    return { ...EMPTY, service: plan ? planRequest(plan) : offer?.name ?? '' };
  });
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const update = (change: Partial<typeof EMPTY>) => setFields((current) => ({ ...current, ...change }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state === 'sending') return;
    setState('sending');
    try {
      await sendForm('project-request', { ...fields, service: fields.service || 'Not sure yet' });
      setState('sent');
    } catch {
      setState('failed');
    }
  };

  const mailLink = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Project request from ${fields.name}`)}&body=${encodeURIComponent(`Service: ${fields.service || 'Not sure yet'}\n\n${fields.details}`)}`;

  return (
    <div className="hx hx-wrap">
      <div className="hx-page-head">
        <h1>Tell us what you are building</h1>
        <p className="hx-lead">A few lines are enough.{CONTACT_EMAIL ? <> You can also write to <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold underline underline-offset-4">{CONTACT_EMAIL}</a>.</> : null}</p>
      </div>
      <div className="hx-two hx-form-grid pb-28">
        {state === 'sent' ? (
          <div className="hx-form content-start" role="status">
            <h2>We have your request</h2>
            <p>We will answer at <strong className="break-all">{fields.email}</strong>. If you do not see a reply, check your spam folder.</p>
            <div><button type="button" className="hx-button" onClick={() => { setFields(EMPTY); setState('idle'); }}>Send another request</button></div>
          </div>
        ) : (
          <form onSubmit={submit} className="hx-form" aria-label="Project request">
            <TextField label="Your name" name="name" autoComplete="name" maxLength={100} value={fields.name} onChange={(event) => update({ name: event.target.value })} required />
            <TextField label="Your email" name="email" type="email" autoComplete="email" maxLength={200} value={fields.email} onChange={(event) => update({ email: event.target.value })} required />
            <SelectField label="Service or plan" name="service" value={fields.service} onChange={(event) => update({ service: event.target.value })}>
              <option value="">I am not sure yet</option>
              <optgroup label="Monthly plans">{PLANS.map((plan) => <option key={plan.id} value={planRequest(plan)}>{planRequest(plan)}</option>)}</optgroup>
              {SERVICE_KEYS.map((key) => <optgroup key={key} label={SERVICES[key].name}>{offersFor(key).map((offer) => <option key={offer.id} value={offer.name}>{offer.name}</option>)}</optgroup>)}
              <option value="More than one">More than one</option>
            </SelectField>
            <TextAreaField label="Your project" name="details" maxLength={3000} value={fields.details} onChange={(event) => update({ details: event.target.value })} hint="What are you building, and what is the problem? Never send a private key or seed phrase." required rows={7} />
            {/* People never see this field. A program that fills it in is ignored. */}
            <div hidden><label>Leave this empty <input name="website" tabIndex={-1} autoComplete="off" value={fields.website} onChange={(event) => update({ website: event.target.value })} /></label></div>
            <div>
              {state === 'failed' ? <div role="alert" className="mb-4 font-semibold text-risk">We could not send it. Your text is still here. {CONTACT_EMAIL ? <>Try again, or <a className="underline underline-offset-4" href={mailLink}>send it by email</a>.</> : 'Try again in a few minutes.'}</div> : null}
              <button type="submit" className="hx-button" aria-disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send request'}</button>
              <p className="mt-3 text-soft">We use this only to answer you. <Go to="/docs/privacy" onNavigate={onNavigate} className="underline underline-offset-4">Privacy policy</Go></p>
            </div>
          </form>
        )}
        <section aria-labelledby="contact-next">
          <h2 id="contact-next">What happens next</h2>
          <ol className="hx-next">{NEXT.map(([title, text]) => <li key={title}><strong>{title}</strong>{text}</li>)}</ol>
          <Go to="/docs/client-guide" onNavigate={onNavigate} className="hx-more">What we need from you</Go>
        </section>
      </div>
    </div>
  );
}
