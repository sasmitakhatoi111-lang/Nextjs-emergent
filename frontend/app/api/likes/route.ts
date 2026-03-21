import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

// GET /api/likes - Check if user liked something
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ liked: false });
    }

    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('type'); // 'question' or 'answer'
    const targetId = searchParams.get('target_id');

    if (!targetType || !targetId) {
      return NextResponse.json({ error: 'Type and target_id required' }, { status: 400 });
    }

    const db = await getDb();
    const like = await db.collection('likes').findOne({
      user_id: user.user_id,
      target_type: targetType,
      target_id: targetId
    });

    return NextResponse.json({ liked: !!like });
  } catch (error) {
    console.error('Like check error:', error);
    return NextResponse.json({ error: 'Failed to check like status' }, { status: 500 });
  }
}

// POST /api/likes - Toggle like
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { target_type, target_id } = body;

    if (!target_type || !target_id) {
      return NextResponse.json({ error: 'Target type and ID required' }, { status: 400 });
    }

    if (!['question', 'answer'].includes(target_type)) {
      return NextResponse.json({ error: 'Invalid target type' }, { status: 400 });
    }

    const db = await getDb();
    const collection = target_type === 'question' ? 'questions' : 'answers';
    const idField = target_type === 'question' ? 'question_id' : 'answer_id';

    // Check target exists
    const target = await db.collection(collection).findOne({ [idField]: target_id });
    if (!target) {
      return NextResponse.json({ error: `${target_type} not found` }, { status: 404 });
    }

    // Check existing like
    const existingLike = await db.collection('likes').findOne({
      user_id: user.user_id,
      target_type,
      target_id
    });

    const now = new Date();

    if (existingLike) {
      // Unlike
      await db.collection('likes').deleteOne({ _id: existingLike._id });
      await db.collection(collection).updateOne(
        { [idField]: target_id },
        { $inc: { like_count: -1 } }
      );

      // Remove reputation from target owner
      if (target.user_id !== user.user_id) {
        await db.collection('users').updateOne(
          { user_id: target.user_id },
          { $inc: { reputation: -10 } }
        );
      }

      const updatedTarget = await db.collection(collection).findOne(
        { [idField]: target_id },
        { projection: { like_count: 1 } }
      );

      return NextResponse.json({ 
        liked: false, 
        like_count: updatedTarget?.like_count || 0 
      });
    } else {
      // Like
      await db.collection('likes').insertOne({
        like_id: `like_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
        user_id: user.user_id,
        target_type,
        target_id,
        created_at: now
      });

      await db.collection(collection).updateOne(
        { [idField]: target_id },
        { $inc: { like_count: 1 } }
      );

      // Award reputation to target owner (+10)
      if (target.user_id !== user.user_id) {
        await db.collection('users').updateOne(
          { user_id: target.user_id },
          { $inc: { reputation: 10 } }
        );

        await db.collection('reputation_events').insertOne({
          event_id: `rep_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
          user_id: target.user_id,
          event_type: 'receive_upvote',
          points: 10,
          reference_id: target_id,
          reference_type: target_type,
          created_at: now
        });

        // Create notification
        await db.collection('notifications').insertOne({
          notification_id: `n_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
          user_id: target.user_id,
          type: 'upvote',
          title: `Your ${target_type} received an upvote`,
          message: `${user.username} upvoted your ${target_type}`,
          link: target_type === 'question' 
            ? `/questions/${target.slug}` 
            : `/questions/${target.question_id}`,
          is_read: false,
          created_at: now
        });
      }

      const updatedTarget = await db.collection(collection).findOne(
        { [idField]: target_id },
        { projection: { like_count: 1 } }
      );

      return NextResponse.json({ 
        liked: true, 
        like_count: updatedTarget?.like_count || 0 
      });
    }
  } catch (error) {
    console.error('Like toggle error:', error);
    return NextResponse.json({ error: 'Failed to toggle like' }, { status: 500 });
  }
}
