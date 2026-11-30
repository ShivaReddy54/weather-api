/**
 * DELETE /api/showings/:id — removes a saved showing.
 * 204 removed · 404 not found · 403 cross-origin.
 */

import { NextRequest, NextResponse } from 'next/server';
import { showingsStore } from '../../../../lib/store';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'cache-control': 'no-store' } as const;

function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get('host');
  } catch {
    return false;
  }
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: 'FORBIDDEN', message: 'Request blocked.' }, { status: 403, headers: NO_STORE });
  }

  const { id } = await ctx.params; // Next 15: params is a Promise

  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json(
      { error: 'BAD_ID', message: 'Invalid showing id.' },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const removed = await showingsStore.remove(id);
    if (!removed) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'That showing no longer exists.' },
        { status: 404, headers: NO_STORE },
      );
    }
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error('[api/showings/:id] DELETE failed:', err);
    return NextResponse.json(
      { error: 'INTERNAL', message: 'Could not delete the showing. Please try again.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
