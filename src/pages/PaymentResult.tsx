import { Link } from '../components/ui';

type PaymentResultProps = {
  kind: 'success' | 'cancel';
};

export default function PaymentResult({ kind }: PaymentResultProps) {
  const checkoutId = new URLSearchParams(window.location.search).get('checkout_id');
  const isSuccessRedirect = kind === 'success';

  return (
    <section className="mx-auto w-[calc(100%-2.5rem)] max-w-2xl pb-28 pt-16">
      <h1 className="text-4xl font-bold sm:text-5xl">{isSuccessRedirect ? 'We received your payment request' : 'Payment cancelled'}</h1>
      <p className="mt-5 text-lg leading-8">
        {isSuccessRedirect
          ? 'Your project shows the payment as complete when our payment provider confirms it. This can take a few minutes.'
          : 'You were not charged. You can try again from your project.'}
      </p>
      {checkoutId ? <p className="mt-4 break-all text-soft">Reference: {checkoutId}</p> : null}
      <Link className="mt-8 inline-flex font-semibold" href="/dashboard">Go to your dashboard</Link>
    </section>
  );
}
