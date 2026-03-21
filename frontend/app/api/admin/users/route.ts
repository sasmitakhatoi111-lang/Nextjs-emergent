import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// GET /api/admin/users - Get all users (admin)
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.is_admin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';

    const db = await getDb();
    const skip = (page - 1) * limit;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: any = { is_deleted: { $ne: true } };
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { full_name: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await db.collection('users')
      .find(query, { projection: { _id: 0, password: 0 } })
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    const total = await db.collection('users').countDocuments(query);

    return NextResponse.json({
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Admin users error:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

// PUT /api/admin/users - Update user (admin)
export async function PUT(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !currentUser.is_admin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { user_id, action, data } = body;

    if (!user_id || !action) {
      return NextResponse.json({ error: 'User ID and action required' }, { status: 400 });
    }

    const db = await getDb();

    switch (action) {
      case 'verify':
        await db.collection('users').updateOne(
          { user_id },
          { $set: { is_verified: true, updated_at: new Date() } }
        );
        break;
      case 'unverify':
        await db.collection('users').updateOne(
          { user_id },
          { $set: { is_verified: false, updated_at: new Date() } }
        );
        break;
      case 'make_admin':
        await db.collection('users').updateOne(
          { user_id },
          { $set: { is_admin: true, updated_at: new Date() } }
        );
        break;
      case 'remove_admin':
        await db.collection('users').updateOne(
          { user_id },
          { $set: { is_admin: false, updated_at: new Date() } }
        );
        break;
      case 'ban':
        await db.collection('users').updateOne(
          { user_id },
          { $set: { is_banned: true, banned_at: new Date(), updated_at: new Date() } }
        );
        break;
      case 'unban':
        await db.collection('users').updateOne(
          { user_id },
          { $set: { is_banned: false, updated_at: new Date() }, $unset: { banned_at: '' } }
        );
        break;
      case 'delete':
        await db.collection('users').updateOne(
          { user_id },
          { $set: { is_deleted: true, deleted_at: new Date(), updated_at: new Date() } }
        );
        break;
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Admin user update error:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}
