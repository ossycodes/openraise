import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ApiError, apiAs } from '../../../../_lib/api';
import { VolunteerOpportunityForm } from '../../../_components/volunteer-opportunity-form';
import { setVolunteerStatus } from '../../../volunteer-actions';

type Signup = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  createdAt: string;
};
type Opportunity = {
  id: string;
  role: string;
  description: string;
  date: string;
  location: string;
  slots: number;
  status: 'OPEN' | 'CLOSED';
  signups: Signup[];
};

export const metadata = { title: 'Volunteer opportunities' };

export default async function VolunteersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const path = `/dashboard/organisations/${id}/volunteers`;
  let opportunities: Opportunity[];
  try {
    opportunities = await apiAs<Opportunity[]>(
      `/organisations/${encodeURIComponent(id)}/volunteer-opportunities/manage`,
      { returnTo: path },
    );
  } catch (error) {
    if (error instanceof ApiError && [403, 404].includes(error.status))
      notFound();
    throw error;
  }
  return (
    <>
      <Link className="back-link" href={`/dashboard/organisations/${id}`}>
        ← Organisation
      </Link>
      <div className="dashboard-heading">
        <div>
          <div className="section-eyebrow">Organisation</div>
          <h1>Volunteer opportunities</h1>
          <p className="dashboard-lede">
            Publish roles and review volunteer contact details.
          </p>
        </div>
      </div>
      <section className="dashboard-panel">
        <h2>Post an opportunity</h2>
        <VolunteerOpportunityForm organisationId={id} />
      </section>
      <section className="owner-update-history">
        <h2>Opportunities and sign-ups</h2>
        {opportunities.length ? (
          opportunities.map((opportunity) => (
            <article className="owner-update-card" key={opportunity.id}>
              <div>
                <span
                  className={`status-pill status-${opportunity.status.toLowerCase()}`}
                >
                  {opportunity.status === 'OPEN' ? 'Open' : 'Closed'}
                </span>
                <h3>{opportunity.role}</h3>
                <p>
                  {opportunity.date} · {opportunity.location} ·{' '}
                  {opportunity.slots} places
                </p>
                {opportunity.description && <p>{opportunity.description}</p>}
              </div>
              <form action={setVolunteerStatus}>
                <input type="hidden" name="organisationId" value={id} />
                <input
                  type="hidden"
                  name="opportunityId"
                  value={opportunity.id}
                />
                <input
                  type="hidden"
                  name="status"
                  value={opportunity.status === 'OPEN' ? 'CLOSED' : 'OPEN'}
                />
                <button className="text-button">
                  {opportunity.status === 'OPEN'
                    ? 'Close sign-ups'
                    : 'Reopen sign-ups'}
                </button>
              </form>
              <div className="volunteer-signups">
                <h4>Sign-ups ({opportunity.signups.length})</h4>
                {opportunity.signups.length ? (
                  opportunity.signups.map((signup) => (
                    <div className="volunteer-signup-row" key={signup.id}>
                      <strong>{signup.name}</strong> ·{' '}
                      <a href={`mailto:${encodeURIComponent(signup.email)}`}>
                        {signup.email}
                      </a>
                      {signup.phone && (
                        <>
                          {' '}
                          ·{' '}
                          <a href={`tel:${encodeURIComponent(signup.phone)}`}>
                            {signup.phone}
                          </a>
                        </>
                      )}
                      {signup.message && <p>{signup.message}</p>}
                      <small>
                        {new Date(signup.createdAt).toLocaleDateString(
                          'en-GB',
                          { timeZone: 'Africa/Lagos', dateStyle: 'medium' },
                        )}
                      </small>
                    </div>
                  ))
                ) : (
                  <p className="empty-copy">No one has signed up yet.</p>
                )}
              </div>
            </article>
          ))
        ) : (
          <p className="empty-copy">No volunteer opportunities yet.</p>
        )}
      </section>
    </>
  );
}
