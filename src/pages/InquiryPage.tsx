import { useState, type FormEvent } from 'react';
import { SelectField, TextAreaField, TextField } from '../components/ui';
import { CONTACT_EMAIL } from '../config/site.js';
import { Go, type Navigate } from '../modules/site/Go';

const NEXT = [
  ['We read it and ask questions', 'Often one or two emails are enough to understand the problem.'],
  ['We send a proposal', 'It has the scope, a price for each service and the total.'],
  ['You decide', 'Nothing starts, and nothing is due, before you accept.'],
];

export default function InquiryPage({ onNavigate }: { onNavigate: Navigate }) {
  const [name, setName] = useState('');
  const [service, setService] = useState('');
  const [details, setDetails] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const subject = `Project request from ${name}`;
    const body = [`Name: ${name}`, `Service: ${service || 'Not sure yet'}`, '', details].join('\n');
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="hx hx-wrap">
      <div className="hx-page-head">
        <h1>Tell us what you are building</h1>
        <p className="hx-lead">A few lines are enough. You can also write to <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold underline underline-offset-4">{CONTACT_EMAIL}</a>.</p>
      </div>
      <div className="hx-two hx-form-grid pb-28">
        <form onSubmit={submit} className="hx-form" aria-label="Project request">
          <TextField label="Your name" name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required />
          <SelectField label="Service" name="service" value={service} onChange={(event) => setService(event.target.value)}>
            <option value="">I am not sure yet</option>
            <option value="Build">Build: cloud and releases</option>
            <option value="Automate">Automate: routine work</option>
            <option value="Operate">Operate: releases and incidents</option>
            <option value="Grow">Grow: content and community</option>
            <option value="More than one">More than one</option>
          </SelectField>
          <TextAreaField label="Your project" name="details" value={details} onChange={(event) => setDetails(event.target.value)} hint="What are you building, and what is the problem? Never send a private key or seed phrase." required rows={7} />
          <div>
            <button type="submit" className="hx-button">Open the email</button>
            <p className="mt-3 text-soft">Your email app opens with this text. You check it and send it. This website does not store it.</p>
          </div>
        </form>
        <section aria-labelledby="contact-next">
          <h2 id="contact-next">What happens next</h2>
          <ol className="hx-next">{NEXT.map(([title, text]) => <li key={title}><strong>{title}</strong>{text}</li>)}</ol>
          <Go to="/docs/client-guide" onNavigate={onNavigate} className="hx-more">What we need from you</Go>
        </section>
      </div>
    </div>
  );
}
