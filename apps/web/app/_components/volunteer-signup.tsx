'use client';

import { useState, type FormEvent } from 'react';

export function VolunteerSignup({ opportunityId }: { opportunityId: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || done) return;
    setPending(true);
    setMessage('');
    const values = new FormData(event.currentTarget);
    try {
      const response = await fetch(
        `/api/volunteer-opportunities/${encodeURIComponent(opportunityId)}/signups`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: values.get('name'),
            email: values.get('email'),
            phone: values.get('phone'),
            message: values.get('message'),
            consent: values.get('consent') === 'on',
          }),
        },
      );
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(
          typeof result?.message === 'string'
            ? result.message
            : 'Could not submit your sign-up. Try again.',
        );
        return;
      }
      setDone(true);
      setMessage(
        'Your sign-up was received. The organisation can contact you by email.',
      );
    } catch {
      setMessage('Could not submit your sign-up. Try again.');
    } finally {
      setPending(false);
    }
  }

  return done ? (
    <p className="dashboard-notice" role="status">
      {message}
    </p>
  ) : (
    <form className="volunteer-signup-form" onSubmit={submit}>
      <h3>Sign up to volunteer</h3>
      <label>
        Your name
        <input name="name" maxLength={100} required autoComplete="name" />
      </label>
      <label>
        Email
        <input
          name="email"
          type="email"
          maxLength={254}
          required
          autoComplete="email"
        />
      </label>
      <label>
        Phone <span className="optional">optional</span>
        <input name="phone" type="tel" maxLength={30} autoComplete="tel" />
      </label>
      <label>
        Message <span className="optional">optional</span>
        <textarea name="message" rows={3} maxLength={1000} />
      </label>
      <label className="checkbox-field">
        <input name="consent" type="checkbox" required />I agree to share these
        contact details with the organisation so it can follow up about this
        opportunity.
      </label>
      {message && (
        <p role="alert" className="field-error">
          {message}
        </p>
      )}
      <button className="primary-button" disabled={pending}>
        {pending ? 'Sending…' : 'Send sign-up'}
      </button>
    </form>
  );
}
