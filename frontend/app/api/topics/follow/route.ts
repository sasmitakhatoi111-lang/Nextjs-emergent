import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// GET: Check if user follows a topic
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ following: false, message: 'Not logged in' });
    }

    const { searchParams } = new URL(request.url);
    const topicSlug = searchParams.get('topic');

    if (!topicSlug) {
      return NextResponse.json({ error: 'Topic slug required' }, { status: 400 });
    }

    const db = await getDb();
    const userData = await db.collection('users').findOne(
      { user_id: user.user_id },
      { projection: { followed_topics: 1 } }
    );

    const followedTopics = userData?.followed_topics || [];
    const following = followedTopics.includes(topicSlug);

    return NextResponse.json({ following, followed_topics: followedTopics });
  } catch (error) {
    console.error('Follow check error:', error);
    return NextResponse.json({ error: 'Failed to check follow status' }, { status: 500 });
  }
}

// POST: Follow or unfollow a topic
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Please login to follow topics' }, { status: 401 });
    }

    const body = await request.json();
    const { topic_slug, action } = body;

    if (!topic_slug) {
      return NextResponse.json({ error: 'Topic slug required' }, { status: 400 });
    }

    if (!action || !['follow', 'unfollow'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const db = await getDb();

    // Verify topic exists
    const topic = await db.collection('topics').findOne({ slug: topic_slug });
    if (!topic) {
      return NextResponse.json({ error: 'Topic not found' }, { status: 404 });
    }

    // Update user's followed topics
    if (action === 'follow') {
      await db.collection('users').updateOne(
        { user_id: user.user_id },
        { 
          $addToSet: { followed_topics: topic_slug },
          $set: { updated_at: new Date() }
        }
      );

      // Increment topic follower count
      await db.collection('topics').updateOne(
        { slug: topic_slug },
        { $inc: { follower_count: 1 } }
      );
    } else {
      await db.collection('users').updateOne(
        { user_id: user.user_id },
        { 
          $pull: { followed_topics: topic_slug },
          $set: { updated_at: new Date() }
        }
      );

      // Decrement topic follower count
      await db.collection('topics').updateOne(
        { slug: topic_slug },
        { $inc: { follower_count: -1 } }
      );
    }

    // Get updated follow status
    const updatedUser = await db.collection('users').findOne(
      { user_id: user.user_id },
      { projection: { followed_topics: 1 } }
    );

    const following = (updatedUser?.followed_topics || []).includes(topic_slug);

    return NextResponse.json({
      success: true,
      following,
      message: action === 'follow' ? 'Topic followed' : 'Topic unfollowed'
    });
  } catch (error) {
    console.error('Follow topic error:', error);
    return NextResponse.json({ error: 'Failed to update follow status' }, { status: 500 });
  }
}
