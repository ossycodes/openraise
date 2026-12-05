---
status: shipped
shipped: 2026-12-05
type: feature
area: growth
milestone: 6
priority: 3
effort: M
tags:
  - feature
---

# AI story writer

The creator answers who the fundraiser is for, what happened or is needed, the
goal and what the funds will pay for. The configured `AiProvider` returns a
title, short summary and story for the campaign editor. The creator reviews and
edits the fields before saving; the AI never saves or publishes the campaign.

The answers are sent to the configured provider only when the creator requests
a draft. AI is disabled by default; see [[AI social posts]] for provider
configuration and rate limits. The API endpoint is `POST /ai/story`.
