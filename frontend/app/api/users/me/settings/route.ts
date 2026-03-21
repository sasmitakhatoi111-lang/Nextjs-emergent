import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// PUT /api/users/me/settings - Update user settings
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const {
      email_notifications,
      new_answers,
      upvotes,
      achievements,
      profile_visibility,
      show_email,
      activity_visibility
    } = body;

    const db = await getDb();

    const settings: Record<string, unknown> = {};
    
    if (email_notifications !== undefined) settings['settings.email_notifications'] = email_notifications;
    if (new_answers !== undefined) settings['settings.new_answers'] = new_answers;
    if (upvotes !== undefined) settings['settings.upvotes'] = upvotes;
    if (achievements !== undefined) settings['settings.achievements'] = achievements;
    if (profile_visibility !== undefined) settings['settings.profile_visibility'] = profile_visibility;
    if (show_email !== undefined) settings['settings.show_email'] = show_email;
    if (activity_visibility !== undefined) settings['settings.activity_visibility'] = activity_visibility;

    settings.updated_at = new Date();

    await db.collection('users').updateOne(
      { user_id: user.user_id },
      { $set: settings }
    );

    const updatedUser = await db.collection('users').findOne(
      { user_id: user.user_id },
      { projection: { _id: 0, password: 0 } }
    );

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error('Settings update error:', error);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}

// GET /api/users/me/settings - Get user settings
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    return NextResponse.json({ settings: user.settings });
  } catch (error) {
    console.error('Settings fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}
