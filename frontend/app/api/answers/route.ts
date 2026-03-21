import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { sendNewAnswerEmail } from '@/lib/email';
import { v4 as uuidv4 } from 'uuid';

// GET /api/answers - Get answers for a question
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const questionId = searchParams.get('question_id');

    if (!questionId) {
      return NextResponse.json({ error: 'Question ID required' }, { status: 400 });
    }

    const db = await getDb();
    const answers = await db.collection('answers')
      .find({ question_id: questionId, is_deleted: { $ne: true } }, { projection: { _id: 0 } })
      .sort({ is_accepted: -1, like_count: -1, created_at: -1 })
      .toArray();

    return NextResponse.json({ answers });
  } catch (error) {
    console.error('Answers fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch answers' }, { status: 500 });
  }
}

// POST /api/answers - Create answer
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { question_id, content } = body;

    if (!question_id || !content || content.length < 30) {
      return NextResponse.json(
        { error: 'Question ID and content (min 30 chars) required' },
        { status: 400 }
      );
    }

    const db = await getDb();

    // Check question exists
    const question = await db.collection('questions').findOne({ question_id });
    if (!question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    const answerId = `a_${uuidv4().replace(/-/g, '').slice(0, 12)}`;
    const now = new Date();

    const answer = {
      answer_id: answerId,
      question_id,
      user_id: user.user_id,
      content,
      like_count: 0,
      comment_count: 0,
      is_accepted: false,
      is_deleted: false,
      created_at: now,
      updated_at: now
    };

    await db.collection('answers').insertOne(answer);

    // Update question answer count
    await db.collection('questions').updateOne(
      { question_id },
      { $inc: { answer_count: 1 } }
    );

    // Award reputation
    await db.collection('users').updateOne(
      { user_id: user.user_id },
      { $inc: { reputation: 5 } }
    );

    await db.collection('reputation_events').insertOne({
      event_id: `rep_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
      user_id: user.user_id,
      event_type: 'answer_question',
      points: 5,
      reference_id: answerId,
      created_at: now
    });

    // Create notification for question owner
    if (question.user_id !== user.user_id) {
      await db.collection('notifications').insertOne({
        notification_id: `n_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
        user_id: question.user_id,
        type: 'new_answer',
        title: 'New answer on your question',
        message: `${user.username} answered your question "${question.title}"`,
        link: `/questions/${question.slug}`,
        is_read: false,
        created_at: now
      });

      // Send email notification
      const questionOwner = await db.collection('users').findOne(
        { user_id: question.user_id },
        { projection: { email: 1, username: 1, settings: 1 } }
      );
      if (questionOwner?.settings?.email_notifications && questionOwner?.settings?.new_answers) {
        sendNewAnswerEmail(
          questionOwner.email,
          questionOwner.username,
          question.title,
          question.slug,
          user.username
        ).catch(console.error);
      }
    }

    return NextResponse.json({ answer }, { status: 201 });
  } catch (error) {
    console.error('Answer create error:', error);
    return NextResponse.json({ error: 'Failed to create answer' }, { status: 500 });
  }
}
