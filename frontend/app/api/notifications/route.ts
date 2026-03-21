import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// GET /api/notifications - Get user notifications
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20');
    const unreadOnly = searchParams.get('unread') === 'true';

    const db = await getDb();
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: any = { user_id: user.user_id };
    if (unreadOnly) {
      query.is_read = false;
    }

    const notifications = await db.collection('notifications')
      .find(query, { projection: { _id: 0 } })
      .sort({ created_at: -1 })
      .limit(limit)
      .toArray();

    const unreadCount = await db.collection('notifications').countDocuments({
      user_id: user.user_id,
      is_read: false
    });

    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    console.error('Notifications fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

// PUT /api/notifications - Mark notifications as read
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { notification_ids, mark_all } = body;

    const db = await getDb();

    if (mark_all) {
      await db.collection('notifications').updateMany(
        { user_id: user.user_id, is_read: false },
        { $set: { is_read: true } }
      );
    } else if (notification_ids && notification_ids.length > 0) {
      await db.collection('notifications').updateMany(
        { 
          notification_id: { $in: notification_ids },
          user_id: user.user_id 
        },
        { $set: { is_read: true } }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Notifications update error:', error);
    return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 });
  }
}
