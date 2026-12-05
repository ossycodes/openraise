'use client';

import { useActionState } from 'react';
import { createVolunteerOpportunity } from '../volunteer-actions';

export function VolunteerOpportunityForm({
  organisationId,
}: {
  organisationId: string;
}) {
  const [state, action, pending] = useActionState(
    createVolunteerOpportunity,
    {},
  );
  return (
    <form action={action} className="campaign-form">
      <input type="hidden" name="organisationId" value={organisationId} />
      <div className="form-field">
        <label htmlFor="volunteer-role">Role</label>
        <input id="volunteer-role" name="role" maxLength={120} required />
      </div>
      <div className="form-field">
        <label htmlFor="volunteer-description">
          Details <span className="optional">optional</span>
        </label>
        <textarea
          id="volunteer-description"
          name="description"
          rows={3}
          maxLength={2000}
        />
      </div>
      <div className="form-row">
        <div className="form-field">
          <label htmlFor="volunteer-date">Date</label>
          <input id="volunteer-date" name="date" type="date" required />
        </div>
        <div className="form-field">
          <label htmlFor="volunteer-location">Location</label>
          <input
            id="volunteer-location"
            name="location"
            maxLength={100}
            required
          />
        </div>
      </div>
      <div className="form-field">
        <label htmlFor="volunteer-slots">Places available</label>
        <input
          id="volunteer-slots"
          name="slots"
          type="number"
          min={1}
          max={1000}
          defaultValue={1}
          required
        />
      </div>
      <button className="primary-button" disabled={pending}>
        {pending ? 'Publishing…' : 'Publish opportunity'}
      </button>
      {state.message && (
        <p
          role="status"
          className={state.ok ? 'form-status ok' : 'field-error'}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
