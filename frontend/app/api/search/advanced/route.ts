import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// GET /api/search/advanced - Advanced search with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const q = searchParams.get('q') || '';
    const type = searchParams.get('type') || 'all'; // all, questions, answers, users
    const topic = searchParams.get('topic');
    const author = searchParams.get('author');
    const hasAccepted = searchParams.get('has_accepted'); // true, false, any
    const minAnswers = parseInt(searchParams.get('min_answers') || '0');
    const sortBy = searchParams.get('sort') || 'relevance'; // relevance, newest, oldest, votes, answers
    const dateFrom = searchParams.get('date_from');
    const dateTo = searchParams.get('date_to');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const skip = (page - 1) * limit;

    const db = await getDb();
    const results: {
      questions: any[];
      answers: any[];
      users: any[];
      total: number;
    } = {
      questions: [],
      answers: [],
      users: [],
      total: 0
    };

    // Build text search query
    const textSearch = q ? { $text: { $search: q } } : {};
    const textScore = q ? { score: { $meta: 'textScore' } } : {};

    // Search Questions
    if (type === 'all' || type === 'questions') {
      const questionQuery: Record<string, any> = {
        is_deleted: { $ne: true },
        ...textSearch
      };

      if (topic) {
        const topicDoc = await db.collection('topics').findOne({ slug: topic });
        if (topicDoc) {
          questionQuery.topic_id = topicDoc.topic_id;
        }
      }

      if (author) {
        const authorDoc = await db.collection('users').findOne({ username: author });
        if (authorDoc) {
          questionQuery.author_id = authorDoc.user_id;
        }
      }

      if (hasAccepted === 'true') {
        questionQuery.has_accepted_answer = true;
      } else if (hasAccepted === 'false') {
        questionQuery.has_accepted_answer = { $ne: true };
      }

      if (minAnswers > 0) {
        questionQuery.answer_count = { $gte: minAnswers };
      }

      if (dateFrom || dateTo) {
        questionQuery.created_at = {};
        if (dateFrom) questionQuery.created_at.$gte = new Date(dateFrom);
        if (dateTo) questionQuery.created_at.$lte = new Date(dateTo);
      }

      // Determine sort order
      let sortOptions: Record<string, any> = {};
      if (q) {
        sortOptions = { score: { $meta: 'textScore' }, created_at: -1 };
      } else {
        switch (sortBy) {
          case 'newest':
            sortOptions = { created_at: -1 };
            break;
          case 'oldest':
            sortOptions = { created_at: 1 };
            break;
          case 'votes':
            sortOptions = { upvotes: -1, created_at: -1 };
            break;
          case 'answers':
            sortOptions = { answer_count: -1, created_at: -1 };
            break;
          default:
            sortOptions = { created_at: -1 };
        }
      }

      const [questions, questionCount] = await Promise.all([
        db.collection('questions')
          .find(questionQuery, { projection: { _id: 0, ...textScore } })
          .sort(sortOptions)
          .skip(skip)
          .limit(limit)
          .toArray(),
        db.collection('questions').countDocuments(questionQuery)
      ]);

      // Get author info
      const authorIds = [...new Set(questions.map(q => q.author_id))];
      const authors = await db.collection('users')
        .find({ user_id: { $in: authorIds } }, { projection: { _id: 0, user_id: 1, username: 1, avatar_url: 1 } })
        .toArray();
      const authorMap = Object.fromEntries(authors.map(a => [a.user_id, a]));

      results.questions = questions.map(q => ({
        ...q,
        author: authorMap[q.author_id] || null
      }));
      results.total += questionCount;
    }

    // Search Users
    if (type === 'all' || type === 'users') {
      const userQuery: Record<string, any> = {
        is_deleted: { $ne: true },
        is_banned: { $ne: true }
      };

      if (q) {
        userQuery.$or = [
          { username: { $regex: q, $options: 'i' } },
          { full_name: { $regex: q, $options: 'i' } },
          { bio: { $regex: q, $options: 'i' } }
        ];
      }

      const [users, userCount] = await Promise.all([
        db.collection('users')
          .find(userQuery, { 
            projection: { 
              _id: 0, 
              user_id: 1, 
              username: 1, 
              full_name: 1, 
              avatar_url: 1, 
              bio: 1, 
              reputation: 1,
              is_verified: 1
            } 
          })
          .sort({ reputation: -1 })
          .skip(type === 'users' ? skip : 0)
          .limit(type === 'users' ? limit : 5)
          .toArray(),
        db.collection('users').countDocuments(userQuery)
      ]);

      results.users = users;
      if (type === 'users') {
        results.total = userCount;
      }
    }

    // Get available topics for filters
    const topics = await db.collection('topics')
      .find({}, { projection: { _id: 0, topic_id: 1, name: 1, slug: 1 } })
      .sort({ question_count: -1 })
      .limit(20)
      .toArray();

    return NextResponse.json({
      ...results,
      filters: {
        topics,
        sortOptions: ['relevance', 'newest', 'oldest', 'votes', 'answers']
      },
      pagination: {
        page,
        limit,
        total: results.total,
        pages: Math.ceil(results.total / limit)
      }
    });
  } catch (error) {
    console.error('Advanced search error:', error);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
