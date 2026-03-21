import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser, generateUniqueSlug } from '@/lib/auth';
import { notifyTopicFollowers } from '@/lib/notifications';
import { v4 as uuidv4 } from 'uuid';

// GET /api/questions - List questions
export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const sort = searchParams.get('sort') || 'newest';
    const topic = searchParams.get('topic');
    // feed parameter can be used for personalization later
    // const feed = searchParams.get('feed') || 'explore';

    const skip = (page - 1) * limit;

    // Build query
    const query: Record<string, unknown> = { is_deleted: { $ne: true } };
    if (topic) {
      query['topic.slug'] = topic;
    }

    // Build sort
    let sortQuery: Record<string, 1 | -1> = { created_at: -1 };
    if (sort === 'popular') {
      sortQuery = { like_count: -1, view_count: -1 };
    } else if (sort === 'unanswered') {
      query.answer_count = 0;
    } else if (sort === 'trending') {
      sortQuery = { view_count: -1, created_at: -1 };
    }

    const questions = await db.collection('questions')
      .find(query, { projection: { _id: 0 } })
      .sort(sortQuery)
      .skip(skip)
      .limit(limit)
      .toArray();

    // Get user info for each question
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

    const total = await db.collection('questions').countDocuments(query);

    return NextResponse.json({
      questions: questionsWithUsers,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Questions fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch questions' },
      { status: 500 }
    );
  }
}

// POST /api/questions - Create question
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { title, content, topic_id, tags } = body;

    // Validation
    if (!title || title.length < 15 || title.length > 120) {
      return NextResponse.json(
        { error: 'Title must be between 15 and 120 characters' },
        { status: 400 }
      );
    }

    if (!content || content.length < 30) {
      return NextResponse.json(
        { error: 'Content must be at least 30 characters' },
        { status: 400 }
      );
    }

    const db = await getDb();

    // Get topic info
    let topicData = null;
    if (topic_id) {
      const topic = await db.collection('topics').findOne(
        { topic_id },
        { projection: { _id: 0 } }
      );
      if (topic) {
        topicData = { name: topic.name, slug: topic.slug };
      }
    }

    const slug = await generateUniqueSlug(title, 'questions');
    const questionId = `q_${uuidv4().replace(/-/g, '').slice(0, 12)}`;
    const now = new Date();

    const question = {
      question_id: questionId,
      title,
      slug,
      content,
      topic: topicData,
      topic_id: topic_id || null,
      tags: tags?.slice(0, 3) || [],
      user_id: user.user_id,
      view_count: 0,
      like_count: 0,
      answer_count: 0,
      comment_count: 0,
      has_accepted_answer: false,
      is_deleted: false,
      created_at: now,
      updated_at: now
    };

    await db.collection('questions').insertOne(question);

    // Update topic question count
    if (topic_id) {
      await db.collection('topics').updateOne(
        { topic_id },
        { $inc: { question_count: 1 } }
      );
    }

    // Award reputation
    await db.collection('users').updateOne(
      { user_id: user.user_id },
      { $inc: { reputation: 2 } }
    );

    await db.collection('reputation_events').insertOne({
      event_id: `rep_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
      user_id: user.user_id,
      event_type: 'ask_question',
      points: 2,
      reference_id: questionId,
      created_at: now
    });

    // Notify followers of the topic about the new question
    if (topicData) {
      notifyTopicFollowers(
        db,
        topicData.slug,
        topicData.name,
        user.user_id,
        title,
        slug,
        user.username
      ).catch(err => console.error('Failed to notify topic followers:', err));
    }

    return NextResponse.json({ question }, { status: 201 });
  } catch (error) {
    console.error('Question create error:', error);
    return NextResponse.json(
      { error: 'Failed to create question' },
      { status: 500 }
    );
  }
}
