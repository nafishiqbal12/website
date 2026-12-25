/** functions/api/form.ts checks these fields and sends them to our Telegram chat. */
export type FormFields = {
  'project-request': { name: string; email: string; service: string; details: string; website: string };
  'site-error': { message: string; page: string; browser: string };
};

export async function sendForm<Name extends keyof FormFields>(form: Name, fields: FormFields[Name], send: typeof fetch = fetch) {
  const response = await send('/api/form', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ form, ...fields }),
    signal: AbortSignal.timeout(15_000),
  });
  // A host without the function can answer with a normal page, so the text of the answer is checked too.
  const answer: { result?: string } = response.ok ? await response.json().catch(() => ({})) : {};
  if (answer.result !== 'sent') throw new Error(`The form was not delivered (${response.status}).`);
}
