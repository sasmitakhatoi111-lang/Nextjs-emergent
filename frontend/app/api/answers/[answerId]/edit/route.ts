import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// PUT /api/answers/[answerId]/edit - Edit an answer
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ answerId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { answerId } = await params;
    const body = await request.json();
    const { content } = body;

    if (!content || content.length < 30) {
      return NextResponse.json({ error: 'Content must be at least 30 characters' }, { status: 400 });
    }

    const db = await getDb();

    // Find the answer
    const answer = await db.collection('answers').findOne({ answer_id: answerId, is_deleted: { $ne: true } });

    if (!answer) {
      return NextResponse.json({ error: 'Answer not found' }, { status: 404 });
    }

    // Check ownership
    if (answer.user_id !== user.user_id && !user.is_admin) {
      return NextResponse.json({ error: 'You can only edit your own answers' }, { status: 403 });
    }

    const now = new Date();

    // Update the answer
    await db.collection('answers').updateOne(
      { answer_id: answerId },
      {
        $set: {
          content,
          updated_at: now
        }
      }
    );

    return NextResponse.json({
      success: true,
      message: 'Answer updated successfully'
    });
  } catch (error) {
    console.error('Answer edit error:', error);
    return NextResponse.json({ error: 'Failed to update answer' }, { status: 500 });
  }
}

// DELETE /api/answers/[answerId]/edit - Delete an answer (soft delete)
export async function DELETE(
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

    // Find the answer
    const answer = await db.collection('answers').findOne({ answer_id: answerId, is_deleted: { $ne: true } });

    if (!answer) {
      return NextResponse.json({ error: 'Answer not found' }, { status: 404 });
    }

    // Check ownership
    if (answer.user_id !== user.user_id && !user.is_admin) {
      return NextResponse.json({ error: 'You can only delete your own answers' }, { status: 403 });
    }

    const now = new Date();

    // Soft delete the answer
    await db.collection('answers').updateOne(
      { answer_id: answerId },
      {
        $set: {
          is_deleted: true,
          deleted_at: now,
          deleted_by: user.user_id
        }
      }
    );

    // Decrement the question's answer count
    await db.collection('questions').updateOne(
      { question_id: answer.question_id },
      { $inc: { answer_count: -1 } }
    );

    // If this was an accepted answer, update the question
    if (answer.is_accepted) {
      await db.collection('questions').updateOne(
        { question_id: answer.question_id },
        { $set: { has_accepted_answer: false } }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Answer deleted successfully'
    });
  } catch (error) {
    console.error('Answer delete error:', error);
    return NextResponse.json({ error: 'Failed to delete answer' }, { status: 500 });
  }
}
