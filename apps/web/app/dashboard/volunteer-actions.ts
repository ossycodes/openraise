'use server';

import { revalidatePath } from 'next/cache';
import { ApiError, apiAs } from '../_lib/api';

export type VolunteerFormState = { message?: string; ok?: boolean };

export async function createVolunteerOpportunity(
  _state: VolunteerFormState,
  form: FormData,
): Promise<VolunteerFormState> {
  const id = String(form.get('organisationId') ?? '').trim();
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id))
    return { message: 'Invalid organisation.' };
  const returnTo = `/dashboard/organisations/${id}/volunteers`;
  try {
    await apiAs(
      `/organisations/${encodeURIComponent(id)}/volunteer-opportunities`,
      {
        method: 'POST',
        body: {
          role: String(form.get('role') ?? ''),
          description: String(form.get('description') ?? ''),
          date: String(form.get('date') ?? ''),
          location: String(form.get('location') ?? ''),
          slots: String(form.get('slots') ?? ''),
        },
        returnTo,
      },
    );
  } catch (error) {
    if (error instanceof ApiError) return { message: error.message };
    throw error;
  }
  revalidatePath(returnTo);
  revalidatePath('/organisations/[slug]', 'page');
  return { ok: true, message: 'Opportunity published.' };
}

export async function setVolunteerStatus(form: FormData): Promise<void> {
  const id = String(form.get('organisationId') ?? '').trim();
  const opportunityId = String(form.get('opportunityId') ?? '').trim();
  const status = String(form.get('status') ?? '');
  if (
    !/^[a-zA-Z0-9_-]{1,100}$/.test(id) ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(opportunityId)
  )
    return;
  await apiAs(`/volunteer-opportunities/${encodeURIComponent(opportunityId)}`, {
    method: 'PATCH',
    body: { status },
    returnTo: `/dashboard/organisations/${id}/volunteers`,
  });
  revalidatePath(`/dashboard/organisations/${id}/volunteers`);
  revalidatePath('/organisations/[slug]', 'page');
}
