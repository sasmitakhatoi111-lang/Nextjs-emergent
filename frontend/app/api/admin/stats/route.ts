import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// GET /api/admin/stats - Get admin dashboard stats
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.is_admin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const db = await getDb();

    // Get counts
    const totalUsers = await db.collection('users').countDocuments({ is_deleted: { $ne: true } });
    const totalQuestions = await db.collection('questions').countDocuments({ is_deleted: { $ne: true } });
    const totalAnswers = await db.collection('answers').countDocuments({ is_deleted: { $ne: true } });
    const totalTopics = await db.collection('topics').countDocuments();

    // Get recent activity (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const newUsers = await db.collection('users').countDocuments({ 
      created_at: { $gte: sevenDaysAgo },
      is_deleted: { $ne: true } 
    });
    const newQuestions = await db.collection('questions').countDocuments({ 
      created_at: { $gte: sevenDaysAgo },
      is_deleted: { $ne: true } 
    });
    const newAnswers = await db.collection('answers').countDocuments({ 
      created_at: { $gte: sevenDaysAgo },
      is_deleted: { $ne: true } 
    });

    // Get top users by reputation
    const topUsers = await db.collection('users')
      .find({ is_deleted: { $ne: true } }, { projection: { _id: 0, password: 0 } })
      .sort({ reputation: -1 })
      .limit(10)
      .toArray();

    // Get recent questions
    const recentQuestions = await db.collection('questions')
      .find({ is_deleted: { $ne: true } }, { projection: { _id: 0 } })
      .sort({ created_at: -1 })
      .limit(10)
      .toArray();

    // Get flagged content count (if exists)
    const flaggedCount = await db.collection('reports').countDocuments({ 
      status: 'pending' 
    }).catch(() => 0);

    return NextResponse.json({
      stats: {
        totalUsers,
        totalQuestions,
        totalAnswers,
        totalTopics,
        newUsers,
        newQuestions,
        newAnswers,
        flaggedCount
      },
      topUsers,
      recentQuestions
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
