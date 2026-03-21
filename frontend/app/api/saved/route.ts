import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

// GET /api/saved - Get user's saved questions
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const db = await getDb();
    
    const savedItems = await db.collection('saved_questions')
      .find({ user_id: user.user_id }, { projection: { _id: 0 } })
      .sort({ created_at: -1 })
      .toArray();

    const questionIds = savedItems.map(s => s.question_id);
    const questions = await db.collection('questions')
      .find({ question_id: { $in: questionIds }, is_deleted: { $ne: true } }, { projection: { _id: 0 } })
      .toArray();

    // Get users
    const userIds = [...new Set(questions.map(q => q.user_id))];
    const users = await db.collection('users')
      .find({ user_id: { $in: userIds } }, { projection: { _id: 0, password: 0 } })
      .toArray();
    const userMap = new Map(users.map(u => [u.user_id, u]));

    const questionsWithUsers = questions.map(q => ({
      ...q,
      user: userMap.get(q.user_id) ? {
        username: userMap.get(q.user_id)?.username,
        avatar_url: userMap.get(q.user_id)?.avatar_url,
        reputation: userMap.get(q.user_id)?.reputation
      } : null
    }));

    return NextResponse.json({ questions: questionsWithUsers });
  } catch (error) {
    console.error('Saved fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch saved questions' }, { status: 500 });
  }
}

// POST /api/saved - Toggle save question
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { question_id } = body;

    if (!question_id) {
      return NextResponse.json({ error: 'Question ID required' }, { status: 400 });
    }

    const db = await getDb();

    // Check question exists
    const question = await db.collection('questions').findOne({ question_id });
    if (!question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    // Check existing save
    const existingSave = await db.collection('saved_questions').findOne({
      user_id: user.user_id,
      question_id
    });

    if (existingSave) {
      // Unsave
      await db.collection('saved_questions').deleteOne({ _id: existingSave._id });
      return NextResponse.json({ saved: false });
    } else {
      // Save
      await db.collection('saved_questions').insertOne({
        save_id: `save_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
        user_id: user.user_id,
        question_id,
        created_at: new Date()
      });
      return NextResponse.json({ saved: true });
    }
  } catch (error) {
    console.error('Save toggle error:', error);
    return NextResponse.json({ error: 'Failed to toggle save' }, { status: 500 });
  }
}
