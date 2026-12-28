import { useState, type FormEvent } from 'react';
import { Band, PageHero } from '../components/Page';
import { CtaBand } from '../components/CtaBand';
import { CONTACT, SITE } from '../content';

const ENDPOINT = import.meta.env.VITE_FORM_ENDPOINT as string | undefined;
type State = 'idle' | 'sending' | 'sent' | 'failed' | 'unset';

/** Posts JSON to VITE_FORM_ENDPOINT. It says "sent" only when the server says
 *  so, and gives the address instead when it does not. */
export function ContactPage() {
  const [state, setState] = useState<State>('idle');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!ENDPOINT) { setState('unset'); return; }
    setState('sending');
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
      });
      if (res.ok) form.reset();
      setState(res.ok ? 'sent' : 'failed');
    } catch { setState('failed'); }
  };

  return (
    <>
      <PageHero kicker={CONTACT.kicker} title={CONTACT.title} lede={CONTACT.lede} />
      <Band id="form" eyebrow={CONTACT.eyebrow} title={CONTACT.heading} lede={CONTACT.note}>
        <form className="form" onSubmit={submit} aria-busy={state === 'sending'}>
          <div className="form__row">
            <label className="field"><span className="field__label">Your name</span><input name="name" type="text" autoComplete="name" required /></label>
            <label className="field"><span className="field__label">Work email</span><input name="email" type="email" autoComplete="email" required /></label>
          </div>
          <label className="field"><span className="field__label">Organisation</span><input name="organisation" type="text" autoComplete="organization" required /></label>
          <label className="field"><span className="field__label">{CONTACT.question}</span><span className="field__hint">{CONTACT.hint}</span><textarea name="message" required /></label>
          {state === 'sent' && <p className="notice notice--ok" role="status">Thank you. Your message has reached us.</p>}
          {state === 'failed' && <p className="notice" role="alert">That did not send. Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> and it will reach the same place.</p>}
          {state === 'unset' && <p className="notice" role="alert">This form is not connected yet. Set <code>VITE_FORM_ENDPOINT</code> and it will send.</p>}
          <div className="btn-row"><button className="btn btn--primary" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send'}</button></div>
        </form>
      </Band>
      <CtaBand title={CONTACT.close.title} body={CONTACT.close.body} primary={{ to: '#form', label: 'Back to the form' }} secondary={CONTACT.close.next} />
    </>
  );
}
