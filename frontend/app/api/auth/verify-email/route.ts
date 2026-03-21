import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import crypto from 'crypto';

// POST /api/auth/verify-email - Verify email with token
export async function POST(request: NextRequest) {
  try {
    const { token, email } = await request.json();

    if (!token || !email) {
      return NextResponse.json({ error: 'Token and email are required' }, { status: 400 });
    }

    const db = await getDb();
    
    // Hash the token to compare with stored hash
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Find user with valid token
    const user = await db.collection('users').findOne({
      email: email.toLowerCase(),
      verification_token: tokenHash,
      verification_token_expiry: { $gt: new Date() },
      is_deleted: { $ne: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'Invalid or expired verification token' }, { status: 400 });
    }

    if (user.is_verified) {
      return NextResponse.json({ message: 'Email already verified' });
    }

    // Mark user as verified and clear token
    await db.collection('users').updateOne(
      { user_id: user.user_id },
      {
        $set: {
          is_verified: true,
          updated_at: new Date()
        },
        $unset: {
          verification_token: '',
          verification_token_expiry: ''
        }
      }
    );

    // Create achievement notification
    await db.collection('notifications').insertOne({
      notification_id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      user_id: user.user_id,
      type: 'achievement',
      message: 'You verified your email and earned the "Verified" badge!',
      link: '/achievements',
      is_read: false,
      created_at: new Date()
    });

    return NextResponse.json({ message: 'Email verified successfully' });
  } catch (error) {
    console.error('Verify email error:', error);
    return NextResponse.json({ error: 'Failed to verify email' }, { status: 500 });
  }
}
