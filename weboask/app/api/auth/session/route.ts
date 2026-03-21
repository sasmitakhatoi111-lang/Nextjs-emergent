import { NextRequest, NextResponse } from 'next/server';
import { createOrUpdateOAuthUser } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { session_id } = body;

    if (!session_id) {
      return NextResponse.json(
        { error: 'Session ID is required' },
        { status: 400 }
      );
    }

    // Exchange session_id for user data from Emergent Auth
    const response = await fetch(
      'https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data',
      {
        method: 'GET',
        headers: {
          'X-Session-ID': session_id,
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Emergent Auth error:', errorText);
      return NextResponse.json(
        { error: 'Failed to verify session' },
        { status: 401 }
      );
    }

    const sessionData = await response.json();
    const { email, name, picture, session_token } = sessionData;

    // Create or update user
    const user = await createOrUpdateOAuthUser({
      email,
      name,
      picture,
      session_token
    });

    // Set cookie
    const cookieStore = await cookies();
    cookieStore.set('session_token', session_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'none',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 // 7 days
    });

    return NextResponse.json({ user, session_token });
  } catch (error) {
    console.error('OAuth session error:', error);
    return NextResponse.json(
      { error: 'OAuth authentication failed' },
      { status: 500 }
    );
  }
}
