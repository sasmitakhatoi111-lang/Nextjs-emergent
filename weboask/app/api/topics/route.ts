import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// GET /api/topics - List topics
export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);

    const featured = searchParams.get('featured') === 'true';
    const limit = parseInt(searchParams.get('limit') || '50');

    const query: Record<string, unknown> = {};
    if (featured) {
      query.is_featured = true;
    }

    const topics = await db.collection('topics')
      .find(query, { projection: { _id: 0 } })
      .sort({ question_count: -1 })
      .limit(limit)
      .toArray();

    return NextResponse.json({ topics });
  } catch (error) {
    console.error('Topics fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch topics' }, { status: 500 });
  }
}
