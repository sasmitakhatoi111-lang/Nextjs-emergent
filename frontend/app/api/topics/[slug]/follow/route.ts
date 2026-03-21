import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

// POST /api/topics/[slug]/follow - Toggle topic follow
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { slug } = await params;
    const db = await getDb();

    // Check topic exists
    const topic = await db.collection('topics').findOne({ slug });
    if (!topic) {
      return NextResponse.json({ error: 'Topic not found' }, { status: 404 });
    }

    // Check existing follow
    const existingFollow = await db.collection('topic_follows').findOne({
      user_id: user.user_id,
      topic_id: topic.topic_id
    });

    if (existingFollow) {
      // Unfollow
      await db.collection('topic_follows').deleteOne({ _id: existingFollow._id });
      await db.collection('topics').updateOne(
        { topic_id: topic.topic_id },
        { $inc: { follower_count: -1 } }
      );

      return NextResponse.json({ following: false });
    } else {
      // Follow
      await db.collection('topic_follows').insertOne({
        follow_id: `follow_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
        user_id: user.user_id,
        topic_id: topic.topic_id,
        created_at: new Date()
      });

      await db.collection('topics').updateOne(
        { topic_id: topic.topic_id },
        { $inc: { follower_count: 1 } }
      );

      return NextResponse.json({ following: true });
    }
  } catch (error) {
    console.error('Topic follow error:', error);
    return NextResponse.json({ error: 'Failed to toggle follow' }, { status: 500 });
  }
}

// GET /api/topics/[slug]/follow - Check if user follows topic
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ following: false });
    }

    const { slug } = await params;
    const db = await getDb();

    const topic = await db.collection('topics').findOne({ slug });
    if (!topic) {
      return NextResponse.json({ error: 'Topic not found' }, { status: 404 });
    }

    const follow = await db.collection('topic_follows').findOne({
      user_id: user.user_id,
      topic_id: topic.topic_id
    });

    return NextResponse.json({ following: !!follow });
  } catch (error) {
    console.error('Topic follow check error:', error);
    return NextResponse.json({ error: 'Failed to check follow status' }, { status: 500 });
  }
}
