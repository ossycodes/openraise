'use server';

import { apiAs, ApiError } from '../_lib/api';

export type SocialDrafts = {
  x: string;
  whatsapp: string;
  instagram: string;
  facebook: string;
};
export async function generateSocialPosts(
  _state: { drafts?: SocialDrafts; message?: string },
  form: FormData,
): Promise<{ drafts?: SocialDrafts; message?: string }> {
  const id = String(form.get('campaignId') ?? '').trim();
  const updateId = String(form.get('updateId') ?? '').trim();
  if (
    !/^[a-zA-Z0-9_-]{1,100}$/.test(id) ||
    (updateId && !/^[a-zA-Z0-9_-]{1,100}$/.test(updateId))
  )
    return { message: 'Invalid campaign.' };
  try {
    return {
      drafts: await apiAs<SocialDrafts>(
        `/ai/campaigns/${encodeURIComponent(id)}/social-posts`,
        {
          method: 'POST',
          body: updateId ? { updateId } : {},
          returnTo: `/dashboard/campaigns/${id}`,
        },
      ),
    };
  } catch (error) {
    if (error instanceof ApiError) return { message: error.message };
    throw error;
  }
}
