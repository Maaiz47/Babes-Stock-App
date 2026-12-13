import { NextRequest, NextResponse } from 'next/server';
import { previewConsolidation, applyConsolidation } from '@/lib/db';
import { getSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * The move from two stock counts to one.
 *
 * GET previews and writes nothing. POST applies: items with a physical count
 * take it as their stock count, and items without one are archived — put away,
 * not destroyed, so a shelf the count never reached can be brought straight
 * back.
 *
 * Still admin-only, and still requires the caller to echo back the number the
 * preview quoted. Archiving is reversible, but silently putting away a few
 * hundred items she did not expect is not something to shrug at.
 */

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ preview: await previewConsolidation() });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.isAdmin) {
      return NextResponse.json({ error: 'Admins only' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    if (body?.confirm !== true) {
      return NextResponse.json({ error: 'confirm must be true' }, { status: 400 });
    }
    if (!Number.isInteger(body?.expect_archive)) {
      return NextResponse.json({ error: 'expect_archive is required' }, { status: 400 });
    }

    // Re-read rather than trusting the number the client is holding, so the
    // check is against the database as it is right now.
    const preview = await previewConsolidation();
    if (preview.willArchive !== body.expect_archive) {
      return NextResponse.json(
        {
          error:
            `The data changed since you previewed it — ${preview.willArchive} items would now be ` +
            `archived, not ${body.expect_archive}. Nothing was changed. Review it again.`,
          preview,
        },
        { status: 409 }
      );
    }

    const result = await applyConsolidation(session.username);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
