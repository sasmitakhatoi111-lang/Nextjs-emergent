import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// PUT /api/questions/[slug]/edit - Edit a question
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { slug } = await params;
    const body = await request.json();
    const { title, content, tags } = body;

    if (!title || title.length < 10) {
      return NextResponse.json({ error: 'Title must be at least 10 characters' }, { status: 400 });
    }

    if (!content || content.length < 30) {
      return NextResponse.json({ error: 'Content must be at least 30 characters' }, { status: 400 });
    }

    const db = await getDb();

    // Find the question
    const question = await db.collection('questions').findOne({ slug, is_deleted: { $ne: true } });

    if (!question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    // Check ownership
    if (question.user_id !== user.user_id && !user.is_admin) {
      return NextResponse.json({ error: 'You can only edit your own questions' }, { status: 403 });
    }

    const now = new Date();

    // Update the question
    await db.collection('questions').updateOne(
      { slug },
      {
        $set: {
          title,
          content,
          tags: tags || question.tags,
          updated_at: now
        }
      }
    );

    return NextResponse.json({
      success: true,
      message: 'Question updated successfully'
    });
  } catch (error) {
    console.error('Question edit error:', error);
    return NextResponse.json({ error: 'Failed to update question' }, { status: 500 });
  }
}

// DELETE /api/questions/[slug]/edit - Delete a question (soft delete)
export async function DELETE(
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

    // Find the question
    const question = await db.collection('questions').findOne({ slug, is_deleted: { $ne: true } });

    if (!question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    // Check ownership
    if (question.user_id !== user.user_id && !user.is_admin) {
      return NextResponse.json({ error: 'You can only delete your own questions' }, { status: 403 });
    }

    const now = new Date();

    // Soft delete the question
    await db.collection('questions').updateOne(
      { slug },
      {
        $set: {
          is_deleted: true,
          deleted_at: now,
          deleted_by: user.user_id
        }
      }
    );

    // Also soft delete all answers to this question
    await db.collection('answers').updateMany(
      { question_id: question.question_id },
      {
        $set: {
          is_deleted: true,
          deleted_at: now,
          deleted_by: user.user_id
        }
      }
    );

    return NextResponse.json({
      success: true,
      message: 'Question deleted successfully'
    });
  } catch (error) {
    console.error('Question delete error:', error);
    return NextResponse.json({ error: 'Failed to delete question' }, { status: 500 });
  }
}
