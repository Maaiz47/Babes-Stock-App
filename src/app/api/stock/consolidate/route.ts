import { NextRequest, NextResponse } from 'next/server';
import { previewConsolidation, applyConsolidation } from '@/lib/db';
import { getSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * The one-time move from two stock counts to one.
 *
 * GET previews and writes nothing. POST applies, and deletes every item with no
 * physical count — irreversible, so it is admin-only and requires the caller to
 * echo back the exact number of rows the preview said would be deleted. If the
 * data has shifted since she looked (someone counted another item, an import
 * ran), the number will not match and the call is refused rather than deleting
 * a different set than the one she approved.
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
    if (!Number.isInteger(body?.expect_delete)) {
      return NextResponse.json({ error: 'expect_delete is required' }, { status: 400 });
    }

    // Re-read rather than trusting the number the client is holding, so the
    // check is against the database as it is right now.
    const preview = await previewConsolidation();
    if (preview.willDelete !== body.expect_delete) {
      return NextResponse.json(
        {
          error:
            `The data changed since you previewed it — ${preview.willDelete} items would now be ` +
            `deleted, not ${body.expect_delete}. Nothing was changed. Review it again.`,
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
