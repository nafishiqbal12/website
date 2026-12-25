import { CONTACT_EMAIL } from '../../config/site.js';
import type { Navigate } from './Go';

/** The last block of a public page: one question and the way to contact us. */
export function Closing({ title, onNavigate }: { title: string; onNavigate: Navigate }) {
  return (
    <section className="hx-cta" aria-labelledby="hx-cta">
      <div className="hx-wrap">
        <h2 id="hx-cta">{title}</h2>
        <div>
          <p>Tell us in a few lines. We reply with questions or a proposal. A request costs nothing.</p>
          <button type="button" className="hx-button" onClick={() => onNavigate('/contact')}>Discuss your project</button>
          {CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : null}
        </div>
      </div>
    </section>
  );
}
