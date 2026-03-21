import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// GET /api/users/search - Search users for @mentions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 20);

    if (query.length < 1) {
      return NextResponse.json({ users: [] });
    }

    const db = await getDb();
    
    // Search by username or full_name
    const users = await db.collection('users')
      .find(
        {
          is_deleted: { $ne: true },
          $or: [
            { username: { $regex: query, $options: 'i' } },
            { full_name: { $regex: query, $options: 'i' } }
          ]
        },
        {
          projection: {
            _id: 0,
            user_id: 1,
            username: 1,
            full_name: 1,
            avatar_url: 1,
            reputation: 1
          }
        }
      )
      .limit(limit)
      .toArray();

    return NextResponse.json({ users });
  } catch (error) {
    console.error('User search error:', error);
    return NextResponse.json({ error: 'Failed to search users' }, { status: 500 });
  }
}
