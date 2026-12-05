export const AI_PROVIDER = Symbol('AI_PROVIDER');

export type SocialPostInput = {
  title: string;
  summary: string;
  story: string;
  update?: { title: string; body: string };
};

export type SocialPostDrafts = {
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

export interface AiProvider {
  socialPosts(input: SocialPostInput): Promise<SocialPostDrafts>;
  storyDraft(input: StoryInput): Promise<StoryDraft>;
}

export class AiProviderError extends Error {
  constructor(
    public readonly code: 'http-error' | 'transport-error' | 'invalid-response',
    public readonly status?: number,
  ) {
    super(`AI provider ${code}${status ? ` (${status})` : ''}`);
    this.name = 'AiProviderError';
  }
}
