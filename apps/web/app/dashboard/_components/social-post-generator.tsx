'use client';

import { useActionState, useEffect, useState } from 'react';
import { generateSocialPosts, type SocialDrafts } from '../ai-actions';

const labels: { key: keyof SocialDrafts; label: string }[] = [
  { key: 'x', label: 'X' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook', label: 'Facebook' },
];
export function SocialPostGenerator({
  campaignId,
  updateId,
}: {
  campaignId: string;
  updateId?: string;
}) {
  const [state, action, pending] = useActionState(
    generateSocialPosts,
    {} as { drafts?: SocialDrafts; message?: string },
  );
  const [copied, setCopied] = useState('');
  const [drafts, setDrafts] = useState<SocialDrafts>();
  useEffect(() => setDrafts(state.drafts), [state.drafts]);
  const headingId = `social-drafts-${campaignId}-${updateId ?? 'campaign'}`;
  return (
    <section className="dashboard-panel" aria-labelledby={headingId}>
      <h2 id={headingId}>Draft social posts</h2>
      <p className="field-hint">
        When you generate drafts, campaign details are sent to the AI provider
        configured for this site. Review and edit each post before sharing;
        nothing is posted automatically.
      </p>
      <form action={action}>
        <input type="hidden" name="campaignId" value={campaignId} />
        {updateId && <input type="hidden" name="updateId" value={updateId} />}
        <button className="primary-button" disabled={pending}>
          {pending ? 'Generating…' : 'Generate social posts'}
        </button>
      </form>
      {state.message && (
        <p role="status" className="dashboard-notice">
          {state.message}
        </p>
      )}
      {(drafts ?? state.drafts) && (
        <div className="social-drafts">
          {labels.map(({ key, label }) => (
            <article key={key} className="social-draft">
              <h3>{label}</h3>
              <textarea
                aria-label={`${label} draft`}
                rows={5}
                value={(drafts ?? state.drafts)![key]}
                onChange={(event) =>
                  setDrafts({
                    ...(drafts ?? state.drafts)!,
                    [key]: event.target.value,
                  })
                }
              />
              <button
                type="button"
                className="text-button"
                onClick={async () => {
                  await navigator.clipboard.writeText(
                    (drafts ?? state.drafts)![key],
                  );
                  setCopied(key);
                }}
              >
                Copy {label}
              </button>
              {copied === key && <span role="status">Copied</span>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
