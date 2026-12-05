'use client';

import { useActionState, useEffect, useState } from 'react';
import { generateStory, type StoryDraft } from '../ai-actions';

export function AiStoryWriter({
  initialAmount,
  initialCurrency,
  onDraft,
  campaignId,
  disabled = false,
}: {
  initialAmount: string;
  initialCurrency: string;
  onDraft: (draft: StoryDraft) => void;
  campaignId?: string;
  disabled?: boolean;
}) {
  const [state, action, pending] = useActionState(
    generateStory,
    {} as { drafts?: StoryDraft; message?: string },
  );
  const [who, setWho] = useState('');
  const [what, setWhat] = useState('');
  const [purpose, setPurpose] = useState('');
  const [amount, setAmount] = useState(initialAmount);
  const [currency, setCurrency] = useState(initialCurrency);

  return (
    <section className="dashboard-panel" aria-labelledby="ai-story-title">
      <h2 id="ai-story-title">Draft your story with AI</h2>
      <p className="field-hint">
        Your answers are sent to this site’s configured AI provider only when
        you generate. Review and edit every draft before saving; AI never
        publishes your campaign.
      </p>
      <form action={action}>
        {campaignId && (
          <input type="hidden" name="campaignId" value={campaignId} />
        )}
        <div className="form-field">
          <label htmlFor="aiWho">Who is this fundraiser for?</label>
          <textarea
            id="aiWho"
            name="aiWho"
            rows={2}
            maxLength={500}
            value={who}
            onChange={(event) => setWho(event.target.value)}
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor="aiWhat">What happened or what is needed?</label>
          <textarea
            id="aiWhat"
            name="aiWhat"
            rows={3}
            maxLength={1500}
            value={what}
            onChange={(event) => setWhat(event.target.value)}
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor="aiAmount">Fundraising goal amount</label>
          <input
            id="aiAmount"
            name="aiAmount"
            maxLength={100}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="aiPurpose">What will the funds pay for?</label>
          <textarea
            id="aiPurpose"
            name="aiPurpose"
            rows={2}
            maxLength={1000}
            value={purpose}
            onChange={(event) => setPurpose(event.target.value)}
            required
          />
        </div>
        <input type="hidden" name="aiCurrency" value={currency} />
        <label className="field-hint" htmlFor="aiCurrencySelect">
          Goal currency
        </label>
        <select
          id="aiCurrencySelect"
          value={currency}
          onChange={(event) => setCurrency(event.target.value)}
        >
          <option value="NGN">NGN</option>
          <option value="USD">USD</option>
          <option value="GHS">GHS</option>
          <option value="KES">KES</option>
        </select>
        <button className="secondary-button" disabled={pending || disabled}>
          {pending ? 'Drafting…' : 'Generate title, summary and story'}
        </button>
      </form>
      {state.message && (
        <p className="field-error" role="status">
          {state.message}
        </p>
      )}
      {state.drafts && (
        <p className="field-hint" role="status">
          Draft added to the campaign fields below. Review and edit it there.
        </p>
      )}
      {state.drafts && <ApplyDraft draft={state.drafts} onDraft={onDraft} />}
    </section>
  );
}

function ApplyDraft({
  draft,
  onDraft,
}: {
  draft: StoryDraft;
  onDraft: (draft: StoryDraft) => void;
}) {
  useEffect(() => onDraft(draft), [draft, onDraft]);
  return null;
}
