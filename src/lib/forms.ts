/** The forms and their fields are declared in public/request.html. Netlify stores them and can email each one to us. */
export type FormFields = {
  'project-request': { name: string; email: string; service: string; details: string; website: string };
  'site-error': { message: string; page: string; browser: string };
};

export async function sendForm<Name extends keyof FormFields>(name: Name, fields: FormFields[Name], send: typeof fetch = fetch) {
  const response = await send('/request.html', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ 'form-name': name, ...fields }).toString(),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`The form was refused (${response.status}).`);
}
