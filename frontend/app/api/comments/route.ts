import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

// GET /api/comments - Get comments for a target
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('type');
    const targetId = searchParams.get('target_id');

    if (!targetType || !targetId) {
      return NextResponse.json({ error: 'Type and target_id required' }, { status: 400 });
    }

    const db = await getDb();
    const comments = await db.collection('comments')
      .find({ 
        target_type: targetType, 
        target_id: targetId,
        is_deleted: { $ne: true }
      }, { projection: { _id: 0 } })
      .sort({ created_at: 1 })
      .toArray();

    // Get users for comments
    const userIds = [...new Set(comments.map(c => c.user_id))];
    const users = await db.collection('users')
      .find({ user_id: { $in: userIds } }, { projection: { _id: 0, password: 0 } })
      .toArray();
    const userMap = new Map(users.map(u => [u.user_id, u]));

    const commentsWithUsers = comments.map(c => ({
      ...c,
      user: userMap.get(c.user_id) ? {
        username: userMap.get(c.user_id)?.username,
        avatar_url: userMap.get(c.user_id)?.avatar_url,
        reputation: userMap.get(c.user_id)?.reputation
      } : null
    }));

    return NextResponse.json({ comments: commentsWithUsers });
  } catch (error) {
    console.error('Comments fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch comments' }, { status: 500 });
  }
}

// POST /api/comments - Create comment
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { target_type, target_id, content } = body;

    if (!target_type || !target_id || !content) {
      return NextResponse.json({ error: 'Target type, ID, and content required' }, { status: 400 });
    }

    if (content.length < 5 || content.length > 600) {
      return NextResponse.json({ error: 'Comment must be between 5 and 600 characters' }, { status: 400 });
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

    const commentId = `comment_${uuidv4().replace(/-/g, '').slice(0, 12)}`;
    const now = new Date();

    const comment = {
      comment_id: commentId,
      target_type,
      target_id,
      user_id: user.user_id,
      content,
      is_deleted: false,
      created_at: now,
      updated_at: now
    };

    await db.collection('comments').insertOne(comment);

    // Update comment count
    await db.collection(collection).updateOne(
      { [idField]: target_id },
      { $inc: { comment_count: 1 } }
    );

    // Create notification for target owner
    if (target.user_id !== user.user_id) {
      await db.collection('notifications').insertOne({
        notification_id: `n_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
        user_id: target.user_id,
        type: 'new_comment',
        title: `New comment on your ${target_type}`,
        message: `${user.username} commented on your ${target_type}`,
        link: target_type === 'question' 
          ? `/questions/${target.slug}` 
          : `/questions/${target.question_id}`,
        is_read: false,
        created_at: now
      });
    }

    return NextResponse.json({ 
      comment: {
        ...comment,
        user: {
          username: user.username,
          avatar_url: user.avatar_url,
          reputation: user.reputation
        }
      }
    }, { status: 201 });
  } catch (error) {
    console.error('Comment create error:', error);
    return NextResponse.json({ error: 'Failed to create comment' }, { status: 500 });
  }
}
