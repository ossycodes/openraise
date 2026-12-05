---
status: shipped
branch: feat/organisation-campaigns-and-payouts
pr: 66
shipped: 2026-12-05
type: feature
area: accounts
milestone: 7
priority: 3
effort: L
tags:
  - feature
---

# Organisations

NGOs, charities and churches raise as an organisation: public profile page,
team members with roles (owner, admin, editor, finance), organisation
verification (CAC / IT registration documents), and campaigns owned by the
organisation rather than one person.

## Part 1: teams

- Create an organisation (verified email; at most 5 owned), public profile at
  `/organisations/<slug>`, dashboard section to edit it and run the team.
- Roles owner, admin, editor, finance. Owners and admins edit the profile and
  invite; admins can't touch owners; the last owner can't leave or be demoted.
- Emailed invitations (7 days, one open per address, accept only with that
  verified email) at `/organisations/invite`.
- Team changes are in the [[Audit log]]. See
  [[Decisions#Organisations: owners stay in charge, invitations are bound to an address]]
  and [[API#Organisations]].

## Part 2a: verification

- Owners and admins send the CAC registration type, number, name and a
  certificate photo from the organisation page; an administrator outside the
  organisation verifies or declines it from "Organisation checks".
- Verified organisations show a badge and their registered name on the public
  profile. See
  [[Decisions#Organisation verification reuses the identity check, with outsiders deciding]]
  and [[API#Organisation verification]].

## Part 2b: organisation campaigns

Organisation editors can create and manage campaigns owned by the organisation.
They appear on the public profile; campaign editing and updates check the
editor role. A campaign can be published only after the organisation has been
verified, and an administrator checks that status again when approving it.

## Part 2c: organisation payouts

Owners, admins and finance members can add shared payout accounts. The resolved
bank name must match the organisation's verified registered name. Withdrawals
from organisation campaigns use those accounts and require the finance role;
the normal 24-hour account hold, campaign freeze, provider and ledger checks
still apply. Account numbers remain masked in dashboard responses.

## Volunteer opportunities

Owners, admins and editors can publish volunteer opportunities on the public
profile and review contact details from the organisation dashboard. See
[[Volunteer sign-ups]] for the sign-up flow and consent model.
