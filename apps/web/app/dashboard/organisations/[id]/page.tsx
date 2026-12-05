import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  Landmark,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { ApiError, apiAs } from '../../../_lib/api';
import {
  changeMemberRole,
  inviteMember,
  removeMember,
  revokeInvite,
  saveOrganisation,
} from '../../organisation-actions';
import { OrgVerificationForm } from '../../_components/org-verification-form';
import { AddAccountForm } from '../../_components/add-account-form';
import { manageBankAccount } from '../../money-actions';
import type { Bank, BankAccount } from '../../_lib/types';
import {
  REGISTRATION_LABEL,
  ROLE_HINT,
  ROLE_LABEL,
  type OrganisationManage,
  type OrganisationRole,
  type OrgVerificationState,
} from '../types';

export const metadata = { title: 'Organisation' };

const NOTICES: Record<string, string> = {
  created: 'Organisation created. Add a description, then invite your team.',
  saved: 'Profile saved.',
  revoked: 'Invitation withdrawn.',
  role: 'Role changed.',
  removed: 'They were removed from the organisation.',
  joined: 'Welcome to the team.',
};

const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Africa/Lagos',
});

export default async function OrganisationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; notice?: string; email?: string }>;
}) {
  const { id } = await params;
  const { error, notice, email } = await searchParams;
  const returnTo = `/dashboard/organisations/${id}`;
  let d: OrganisationManage;
  let check: OrgVerificationState;
  try {
    [d, check] = await Promise.all([
      apiAs<OrganisationManage>(
        `/organisations/${encodeURIComponent(id)}/manage`,
        { returnTo },
      ),
      apiAs<OrgVerificationState>(
        `/organisations/${encodeURIComponent(id)}/verification`,
        { returnTo },
      ),
    ]);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const { organisation: org, myRole, members, invites } = d;
  let accounts: BankAccount[] = [];
  let banks: Bank[] = [];
  const canManageMoney = ['OWNER', 'ADMIN', 'FINANCE'].includes(myRole);
  if (canManageMoney) {
    try {
      [accounts, banks] = await Promise.all([
        apiAs<BankAccount[]>(
          `/organisations/${encodeURIComponent(org.id)}/bank-accounts`,
          { returnTo },
        ),
        apiAs<Bank[]>('/banks', { returnTo }),
      ]);
    } catch (e) {
      if (!(e instanceof ApiError)) throw e;
    }
  }
  const manager = myRole === 'OWNER' || myRole === 'ADMIN';
  /** Roles this person may give: admins can't create owners. */
  const assignable: OrganisationRole[] =
    myRole === 'OWNER'
      ? ['OWNER', 'ADMIN', 'EDITOR', 'FINANCE']
      : ['ADMIN', 'EDITOR', 'FINANCE'];
  const me = members.find((m) => m.you)!;

  return (
    <>
      <Link className="review-back" href="/dashboard/organisations">
        <ArrowLeft size={16} aria-hidden="true" /> All organisations
      </Link>
      <div className="dashboard-heading">
        <div>
          <div className="section-eyebrow">
            Organisation · you are {ROLE_LABEL[myRole].toLowerCase()}
          </div>
          <h1>{org.name}</h1>
        </div>
        <Link className="secondary-button" href={`/organisations/${org.slug}`}>
          Public profile <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
        {['OWNER', 'ADMIN', 'EDITOR'].includes(myRole) && (
          <Link
            className="secondary-button"
            href={`/dashboard/organisations/${org.id}/volunteers`}
          >
            Volunteer opportunities
          </Link>
        )}
      </div>
      {error && (
        <p className="dashboard-notice error" role="alert">
          {error}
        </p>
      )}
      {notice === 'invited' && (
        <p className="dashboard-notice" role="status">
          Invitation sent to {email}. It works for 7 days.
        </p>
      )}
      {notice === 'invite-not-emailed' && (
        <p className="dashboard-notice error" role="alert">
          The invitation to {email} was created, but the email didn’t send. Send
          it again in a moment.
        </p>
      )}
      {notice && NOTICES[notice] && (
        <p className="dashboard-notice" role="status">
          {NOTICES[notice]}
        </p>
      )}

      <div className="dashboard-columns">
        <div className="dashboard-main">
          {['OWNER', 'ADMIN', 'EDITOR'].includes(myRole) && (
            <section className="dashboard-panel">
              <h2>Campaigns</h2>
              <p>
                Create campaigns that belong to this organisation. Editors can
                manage the campaign details and updates.
              </p>
              <Link
                className="primary-button"
                href={`/dashboard/campaigns/new?organisationId=${encodeURIComponent(org.id)}`}
              >
                Create an organisation campaign
              </Link>
            </section>
          )}
          {canManageMoney && (
            <section
              className="dashboard-panel"
              aria-labelledby="org-payout-title"
            >
              <h2 id="org-payout-title">Organisation payout accounts</h2>
              <p className="field-hint">
                Accounts must be in the organisation’s verified registered name.
                New accounts have a 24-hour hold.
              </p>
              {accounts.length === 0 ? (
                <p className="field-hint">
                  No organisation payout accounts yet.
                </p>
              ) : (
                <ul className="account-list">
                  {accounts.map((account) => (
                    <li key={account.id}>
                      <Landmark
                        size={22}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <div className="account-details">
                        <strong>{account.accountName}</strong>
                        <span>
                          {account.bankName} {account.maskedAccountNumber}
                        </span>
                        {account.isDefault && (
                          <span className="status-pill status-active">
                            Default
                          </span>
                        )}
                        {account.nameCheck === 'UNVERIFIED' && (
                          <small>Verify the organisation before payouts.</small>
                        )}
                        {!account.recipientUsable && (
                          <small className="field-error">
                            This account cannot receive payouts. Remove it and
                            add it again.
                          </small>
                        )}
                      </div>
                      <form
                        action={manageBankAccount}
                        className="account-actions"
                      >
                        <input type="hidden" name="id" value={account.id} />
                        <input
                          type="hidden"
                          name="organisationId"
                          value={org.id}
                        />
                        {!account.isDefault && (
                          <button
                            type="submit"
                            name="op"
                            value="default"
                            className="text-button"
                          >
                            Make default
                          </button>
                        )}
                        <button
                          type="submit"
                          name="op"
                          value="remove"
                          className="text-button"
                        >
                          Remove
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
              {accounts.length < 5 && banks.length > 0 && (
                <AddAccountForm banks={banks} organisationId={org.id} />
              )}
              <p className="field-hint privacy-line">
                <ShieldCheck size={13} aria-hidden="true" /> The account name is
                checked with the bank before it is saved.
              </p>
            </section>
          )}
          <section className="dashboard-panel" aria-labelledby="team-title">
            <h2 id="team-title">Team</h2>
            <ul className="org-members">
              {members.map((m) => {
                const canEdit =
                  manager &&
                  !m.you &&
                  (myRole === 'OWNER' || m.role !== 'OWNER');
                return (
                  <li key={m.id}>
                    <div>
                      <strong>
                        {m.name}
                        {m.you && <span className="org-you"> (you)</span>}
                      </strong>
                      <small>
                        {m.email} · joined {date.format(new Date(m.joinedAt))}
                      </small>
                    </div>
                    {canEdit ? (
                      <div className="org-member-actions">
                        <form action={changeMemberRole}>
                          <input type="hidden" name="id" value={org.id} />
                          <input type="hidden" name="memberId" value={m.id} />
                          <label className="sr-only" htmlFor={`role-${m.id}`}>
                            Role for {m.name}
                          </label>
                          <select
                            id={`role-${m.id}`}
                            name="role"
                            defaultValue={m.role}
                          >
                            {assignable.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABEL[r]}
                              </option>
                            ))}
                          </select>
                          <button type="submit" className="text-button">
                            Change
                          </button>
                        </form>
                        <form action={removeMember}>
                          <input type="hidden" name="id" value={org.id} />
                          <input type="hidden" name="memberId" value={m.id} />
                          <button
                            type="submit"
                            className="text-button"
                            aria-label={`Remove ${m.name}`}
                          >
                            Remove
                          </button>
                        </form>
                      </div>
                    ) : (
                      <span className="status-pill status-active">
                        {ROLE_LABEL[m.role]}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            <form action={removeMember} className="org-leave">
              <input type="hidden" name="id" value={org.id} />
              <input type="hidden" name="memberId" value={me.id} />
              <input type="hidden" name="leaving" value="1" />
              <button type="submit" className="text-button">
                Leave this organisation
              </button>
            </form>
          </section>

          <section className="dashboard-panel" aria-labelledby="verify-title">
            <h2 id="verify-title">Verification</h2>
            {check.status === 'VERIFIED' && check.verification ? (
              <p className="org-verified">
                <BadgeCheck size={20} aria-hidden="true" />
                <span>
                  Verified as <strong>{check.verification.verifiedName}</strong>{' '}
                  ({REGISTRATION_LABEL[check.verification.registrationType]}{' '}
                  {check.verification.registrationNumber}). The public profile
                  shows a verified badge.
                </span>
              </p>
            ) : check.status === 'PENDING' ? (
              <p className="field-hint">
                The registration details are with our team. Owners and admins
                will get an email when they’ve been checked.
              </p>
            ) : (
              <>
                {check.status === 'REJECTED' && check.verification?.reason && (
                  <p className="dashboard-notice error" role="alert">
                    Not verified: {check.verification.reason}
                  </p>
                )}
                <p className="field-hint">
                  Verified organisations show a badge on their profile. Send the
                  registration certificate from the Corporate Affairs Commission
                  (CAC).
                </p>
                {manager ? (
                  <OrgVerificationForm
                    organisationId={org.id}
                    previous={check.verification}
                  />
                ) : (
                  <p className="field-hint">
                    An owner or admin can send the details.
                  </p>
                )}
              </>
            )}
          </section>

          {manager && (
            <section
              className="dashboard-panel"
              aria-labelledby="profile-title"
            >
              <h2 id="profile-title">Public profile</h2>
              <form
                action={saveOrganisation}
                className="campaign-form org-form"
              >
                <input type="hidden" name="id" value={org.id} />
                <div className="form-field">
                  <label htmlFor="org-name">Name</label>
                  <input
                    id="org-name"
                    name="name"
                    defaultValue={org.name}
                    required
                    minLength={2}
                    maxLength={100}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="org-about">
                    About <span className="optional">optional</span>
                  </label>
                  <textarea
                    id="org-about"
                    name="about"
                    defaultValue={org.about}
                    maxLength={2000}
                    rows={5}
                    placeholder="What you do, who you serve and since when."
                  />
                </div>
                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="org-website">
                      Website <span className="optional">optional</span>
                    </label>
                    <input
                      id="org-website"
                      name="website"
                      type="url"
                      defaultValue={org.website ?? ''}
                      maxLength={200}
                      placeholder="https://"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="org-location">
                      Location <span className="optional">optional</span>
                    </label>
                    <input
                      id="org-location"
                      name="location"
                      defaultValue={org.location ?? ''}
                      maxLength={100}
                    />
                  </div>
                </div>
                <div className="form-actions">
                  <button type="submit" className="primary-button">
                    Save profile
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>

        {manager && (
          <aside className="dashboard-side">
            <section className="dashboard-panel" aria-labelledby="invite-title">
              <h2 id="invite-title">Invite someone</h2>
              <form action={inviteMember} className="campaign-form org-form">
                <input type="hidden" name="id" value={org.id} />
                <div className="form-field">
                  <label htmlFor="invite-email">Email</label>
                  <input
                    id="invite-email"
                    name="email"
                    type="email"
                    required
                    maxLength={254}
                  />
                </div>
                <fieldset className="org-roles">
                  <legend>Role</legend>
                  {assignable.map((r) => (
                    <label key={r}>
                      <input
                        type="radio"
                        name="role"
                        value={r}
                        defaultChecked={r === 'EDITOR'}
                        required
                      />
                      <span>
                        <strong>{ROLE_LABEL[r]}</strong>
                        <small>{ROLE_HINT[r]}</small>
                      </span>
                    </label>
                  ))}
                </fieldset>
                <div className="form-actions">
                  <button type="submit" className="primary-button">
                    <Mail size={16} aria-hidden="true" /> Send invitation
                  </button>
                </div>
              </form>
              {invites && invites.length > 0 && (
                <>
                  <h3 className="org-subhead">Waiting to accept</h3>
                  <ul className="org-invites">
                    {invites.map((i) => (
                      <li key={i.id}>
                        <span>
                          <strong>{i.email}</strong>
                          <small>
                            {ROLE_LABEL[i.role]} · until{' '}
                            {date.format(new Date(i.expiresAt))}
                          </small>
                        </span>
                        <form action={revokeInvite}>
                          <input type="hidden" name="id" value={org.id} />
                          <input type="hidden" name="inviteId" value={i.id} />
                          <button
                            type="submit"
                            className="text-button"
                            aria-label={`Withdraw invitation to ${i.email}`}
                          >
                            Withdraw
                          </button>
                        </form>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </aside>
        )}
      </div>
    </>
  );
}
