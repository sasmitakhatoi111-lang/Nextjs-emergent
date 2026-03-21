import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { sendAnswerAcceptedEmail } from '@/lib/email';
import { v4 as uuidv4 } from 'uuid';

// POST /api/answers/[answerId]/accept - Accept or toggle accept status
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ answerId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { answerId } = await params;
    const db = await getDb();

    // Get answer and question
    const answer = await db.collection('answers').findOne({ answer_id: answerId });
    if (!answer) {
      return NextResponse.json({ error: 'Answer not found' }, { status: 404 });
    }

    const question = await db.collection('questions').findOne({ question_id: answer.question_id });
    if (!question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    // Only question owner can accept
    if (question.user_id !== user.user_id) {
      return NextResponse.json({ error: 'Only question owner can accept answers' }, { status: 403 });
    }

    const now = new Date();
    const wasAccepted = answer.is_accepted === true;

    if (wasAccepted) {
      // Toggle off - unaccept this answer
      await db.collection('answers').updateOne(
        { answer_id: answerId },
        { $set: { is_accepted: false, accepted_at: null } }
      );

      await db.collection('questions').updateOne(
        { question_id: answer.question_id },
        { $set: { has_accepted_answer: false } }
      );

      return NextResponse.json({ 
        success: true, 
        is_accepted: false,
        message: 'Answer unaccepted'
      });
    }

    // Unaccept any previously accepted answer
    await db.collection('answers').updateMany(
      { question_id: answer.question_id, is_accepted: true },
      { $set: { is_accepted: false, accepted_at: null } }
    );

    // Accept this answer
    await db.collection('answers').updateOne(
      { answer_id: answerId },
      { $set: { is_accepted: true, accepted_at: now } }
    );

    // Update question
    await db.collection('questions').updateOne(
      { question_id: answer.question_id },
      { $set: { has_accepted_answer: true } }
    );

    // Award reputation only on first accept (not re-accept)
    // Check if user already received reputation for this answer
    const existingEvent = await db.collection('reputation_events').findOne({
      user_id: answer.user_id,
      event_type: 'answer_accepted',
      reference_id: answerId
    });

    if (!existingEvent) {
      // Award reputation to answer author (+15)
      await db.collection('users').updateOne(
        { user_id: answer.user_id },
        { $inc: { reputation: 15 } }
      );

      await db.collection('reputation_events').insertOne({
        event_id: `rep_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
        user_id: answer.user_id,
        event_type: 'answer_accepted',
        points: 15,
        reference_id: answerId,
        created_at: now
      });

      // Award reputation to question author (+2)
      await db.collection('users').updateOne(
        { user_id: user.user_id },
        { $inc: { reputation: 2 } }
      );

      await db.collection('reputation_events').insertOne({
        event_id: `rep_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
        user_id: user.user_id,
        event_type: 'accept_answer',
        points: 2,
        reference_id: answerId,
        created_at: now
      });
    }

    // Create notification for answer author
    if (answer.user_id !== user.user_id) {
      await db.collection('notifications').insertOne({
        notification_id: `n_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
        user_id: answer.user_id,
        type: 'answer_accepted',
        title: 'Your answer was accepted! 🎉',
        message: `Your answer on "${question.title}" was marked as the best answer!`,
        link: `/q/${question.slug}`,
        is_read: false,
        created_at: now
      });

      // Send email notification
      const answerAuthor = await db.collection('users').findOne(
        { user_id: answer.user_id },
        { projection: { email: 1, username: 1, settings: 1 } }
      );
      if (answerAuthor?.settings?.email_notifications) {
        sendAnswerAcceptedEmail(
          answerAuthor.email,
          answerAuthor.username,
          question.title,
          question.slug
        ).catch(console.error);
      }
    }

    return NextResponse.json({ 
      success: true, 
      is_accepted: true,
      message: existingEvent ? 'Answer accepted!' : 'Answer accepted! +15 reputation awarded.'
    });
  } catch (error) {
    console.error('Accept answer error:', error);
    return NextResponse.json({ error: 'Failed to accept answer' }, { status: 500 });
  }
}
