import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// GET /api/admin/analytics - Get analytics data (admin only)
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    
    if (!user || !user.is_admin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');

    const db = await getDb();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get daily activity data
    const dailyQuestions = await db.collection('questions').aggregate([
      { $match: { created_at: { $gte: startDate }, is_deleted: { $ne: true } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]).toArray();

    const dailyAnswers = await db.collection('answers').aggregate([
      { $match: { created_at: { $gte: startDate }, is_deleted: { $ne: true } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]).toArray();

    const dailyUsers = await db.collection('users').aggregate([
      { $match: { created_at: { $gte: startDate }, is_deleted: { $ne: true } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]).toArray();

    // Get top topics by questions
    const topTopics = await db.collection('topics').find(
      {},
      { projection: { _id: 0, topic_id: 1, name: 1, slug: 1, question_count: 1, followers_count: 1 } }
    ).sort({ question_count: -1 }).limit(10).toArray();

    // Get top contributors
    const topContributors = await db.collection('users').find(
      { is_deleted: { $ne: true } },
      { projection: { _id: 0, user_id: 1, username: 1, avatar_url: 1, reputation: 1 } }
    ).sort({ reputation: -1 }).limit(10).toArray();

    // Get recent activity summary
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      questionsToday,
      questionsWeek,
      answersToday,
      answersWeek,
      usersToday,
      usersWeek,
      pendingReports
    ] = await Promise.all([
      db.collection('questions').countDocuments({ created_at: { $gte: yesterday }, is_deleted: { $ne: true } }),
      db.collection('questions').countDocuments({ created_at: { $gte: lastWeek }, is_deleted: { $ne: true } }),
      db.collection('answers').countDocuments({ created_at: { $gte: yesterday }, is_deleted: { $ne: true } }),
      db.collection('answers').countDocuments({ created_at: { $gte: lastWeek }, is_deleted: { $ne: true } }),
      db.collection('users').countDocuments({ created_at: { $gte: yesterday }, is_deleted: { $ne: true } }),
      db.collection('users').countDocuments({ created_at: { $gte: lastWeek }, is_deleted: { $ne: true } }),
      db.collection('reports').countDocuments({ status: 'pending' })
    ]);

    // Format data for charts
    const chartData: Array<{ date: string; questions: number; answers: number; users: number }> = [];
    const dateMap: Record<string, { questions: number; answers: number; users: number }> = {};
    
    // Initialize all dates in range
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      dateMap[dateStr] = { questions: 0, answers: 0, users: 0 };
    }

    // Fill in actual data
    dailyQuestions.forEach(d => { if (dateMap[d._id]) dateMap[d._id].questions = d.count; });
    dailyAnswers.forEach(d => { if (dateMap[d._id]) dateMap[d._id].answers = d.count; });
    dailyUsers.forEach(d => { if (dateMap[d._id]) dateMap[d._id].users = d.count; });

    // Convert to array
    Object.entries(dateMap).forEach(([date, data]) => {
      chartData.push({ date, ...data });
    });

    return NextResponse.json({
      chartData,
      topTopics,
      topContributors,
      summary: {
        questionsToday,
        questionsWeek,
        answersToday,
        answersWeek,
        usersToday,
        usersWeek,
        pendingReports
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Failed to get analytics' }, { status: 500 });
  }
}
