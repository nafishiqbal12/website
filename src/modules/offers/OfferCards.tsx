import { Check } from 'lucide-react';
import type { Navigate } from '../site/Go';
import { fullPrice, offersFor, type ServiceKey } from './offers';

/** The three offers of one service. */
export function OfferCards({ service, onNavigate }: { service: ServiceKey; onNavigate: Navigate }) {
  return (
    <ul className="hx-plans hx-plans-three">
      {offersFor(service).map((offer) => (
        <li key={offer.id}>
          <h3>{offer.name}</h3>
          <p>{offer.choose}</p>
          <strong>{offer.fixed ? null : <small>From </small>}{fullPrice(offer).replace('From ', '')}</strong>
          <p>{offer.result}</p>
          <ul>{offer.includes.map((item) => <li key={item}><Check size={19} aria-hidden="true" />{item}</li>)}</ul>
          <button type="button" className="hx-button" onClick={() => onNavigate(`/contact?service=${offer.id}`)}>Ask for this</button>
          <small>Ready in about {offer.time}.</small>
        </li>
      ))}
    </ul>
  );
}
