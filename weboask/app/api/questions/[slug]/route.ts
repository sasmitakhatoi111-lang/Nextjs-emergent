import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// GET /api/questions/[slug] - Get question by slug
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const db = await getDb();

    const question = await db.collection('questions').findOne(
      { slug, is_deleted: { $ne: true } },
      { projection: { _id: 0 } }
    );

    if (!question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    // Increment view count
    await db.collection('questions').updateOne(
      { slug },
      { $inc: { view_count: 1 } }
    );

    // Get user info
    const user = await db.collection('users').findOne(
      { user_id: question.user_id },
      { projection: { _id: 0, password: 0 } }
    );

    // Get answers
    const answers = await db.collection('answers')
      .find({ question_id: question.question_id, is_deleted: { $ne: true } }, { projection: { _id: 0 } })
      .sort({ is_accepted: -1, like_count: -1, created_at: -1 })
      .toArray();

    // Get answer users
    const answerUserIds = [...new Set(answers.map(a => a.user_id))];
    const answerUsers = await db.collection('users')
      .find({ user_id: { $in: answerUserIds } }, { projection: { _id: 0, password: 0 } })
      .toArray();
    const answerUserMap = new Map(answerUsers.map(u => [u.user_id, u]));

    const answersWithUsers = answers.map(a => ({
      ...a,
      user: answerUserMap.get(a.user_id) ? {
        username: answerUserMap.get(a.user_id)?.username,
        avatar_url: answerUserMap.get(a.user_id)?.avatar_url,
        reputation: answerUserMap.get(a.user_id)?.reputation
      } : null
    }));

    // Get related questions
    const relatedQuestions = await db.collection('questions')
      .find({
        slug: { $ne: slug },
        is_deleted: { $ne: true },
        $or: [
          { 'topic.slug': question.topic?.slug },
          { tags: { $in: question.tags || [] } }
        ]
      }, { projection: { _id: 0, content: 0 } })
      .limit(5)
      .toArray();

    return NextResponse.json({
      question: {
        ...question,
        user: user ? {
          username: user.username,
          full_name: user.full_name,
          avatar_url: user.avatar_url,
          reputation: user.reputation,
          bio: user.bio
        } : null
      },
      answers: answersWithUsers,
      relatedQuestions
    });
  } catch (error) {
    console.error('Question fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch question' },
      { status: 500 }
    );
  }
}
