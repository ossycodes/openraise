import type { NextRequest } from 'next/server';
import { apiOrigin } from '../../../../_lib/campaign-server';
import { privateJson, sameOrigin } from '../../../../_lib/payment-proxy';
import { rateLimitHeaders } from '../../../../_lib/rate-limit-relay';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!sameOrigin(request))
    return privateJson({ message: 'Sign up from this site.' }, 403);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return privateJson({ message: 'Use a valid volunteer application.' }, 400);
  }
  const { id } = await params;
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id))
    return privateJson({ message: 'Opportunity not found.' }, 404);
  try {
    const path = `/volunteer-opportunities/${encodeURIComponent(id)}/signups`;
    const response = await fetch(`${apiOrigin()}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await rateLimitHeaders('POST', path, request.headers)),
      },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    return privateJson(await response.json(), response.status, response);
  } catch {
    return privateJson(
      { message: 'Your sign-up could not be confirmed. Try again shortly.' },
      503,
    );
  }
}
