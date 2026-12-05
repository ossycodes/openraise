---
status: in-progress
type: feature
area: growth
milestone: 6
priority: 3
effort: S
tags:
  - feature
---

# AI social posts

Generate ready-to-post text for X, WhatsApp, Instagram and Facebook from the
campaign (and from new updates), with the campaign link.

Creators and organisation editors can request editable drafts from a published
campaign or a visible update. Drafts are never posted automatically. The
campaign title, summary and story (plus the selected update, when supplied) are
sent to the configured provider only after the creator requests generation.
The feature is off by default. Configure `AI_PROVIDER`, `AI_API_KEY` and
`AI_MODEL`; `openai-compatible` also uses `AI_BASE_URL`. AI requests use the
existing `RATE_LIMIT_AI_MAX` limit.

The endpoint is `POST /ai/campaigns/:id/social-posts` with an optional
`{ "updateId": "..." }` body. It returns `x`, `whatsapp`, `instagram` and
`facebook` draft strings, each including the public campaign link.
