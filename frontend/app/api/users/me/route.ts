import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser, hashPassword } from '@/lib/auth';

// GET /api/users/me - Get current user profile
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error('User fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
  }
}

// PUT /api/users/me - Update current user profile
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const {
      full_name,
      bio,
      avatar_url,
      employment,
      education,
      current_city,
      home_city,
      website
    } = body;

    const db = await getDb();

    const updateData: Record<string, unknown> = {
      updated_at: new Date()
    };

    // Only update provided fields
    if (full_name !== undefined) updateData.full_name = full_name;
    if (bio !== undefined) updateData.bio = bio?.slice(0, 500);
    if (avatar_url !== undefined) updateData.avatar_url = avatar_url;
    if (employment !== undefined) updateData.employment = employment;
    if (education !== undefined) updateData.education = education;
    if (current_city !== undefined) updateData.current_city = current_city;
    if (home_city !== undefined) updateData.home_city = home_city;
    if (website !== undefined) updateData.website = website;

    await db.collection('users').updateOne(
      { user_id: user.user_id },
      { $set: updateData }
    );

    const updatedUser = await db.collection('users').findOne(
      { user_id: user.user_id },
      { projection: { _id: 0, password: 0 } }
    );

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error('User update error:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}
