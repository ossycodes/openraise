'use server';

import { apiAs, ApiError } from '../_lib/api';

export type SocialDrafts = {
  x: string;
  whatsapp: string;
  instagram: string;
  facebook: string;
};
export type StoryDraft = { title: string; summary: string; story: string };
export type StoryInput = {
  who: string;
  what: string;
  amount: string;
  purpose: string;
  currency: string;
};

export async function generateStory(
  _state: { drafts?: StoryDraft; message?: string },
  form: FormData,
): Promise<{ drafts?: StoryDraft; message?: string }> {
  const input: StoryInput = {
    who: String(form.get('aiWho') ?? '').trim(),
    what: String(form.get('aiWhat') ?? '').trim(),
    amount: String(form.get('aiAmount') ?? '').trim() || 'not specified',
    purpose: String(form.get('aiPurpose') ?? '').trim(),
    currency: String(form.get('aiCurrency') ?? 'NGN'),
  };
  if (!input.who || !input.what || !input.purpose)
    return {
      message:
        'Answer who this is for, what happened, and what the funds will do.',
    };
  const campaignId = String(form.get('campaignId') ?? '').trim();
  if (campaignId && !/^[a-zA-Z0-9_-]{1,100}$/.test(campaignId))
    return { message: 'Invalid campaign.' };
  try {
    return {
      drafts: await apiAs<StoryDraft>('/ai/story', {
        method: 'POST',
        body: input,
        returnTo: campaignId
          ? `/dashboard/campaigns/${encodeURIComponent(campaignId)}`
          : '/dashboard/campaigns/new',
      }),
    };
  } catch (error) {
    if (error instanceof ApiError) return { message: error.message };
    throw error;
  }
}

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
