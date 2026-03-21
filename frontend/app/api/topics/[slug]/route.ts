import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// GET /api/topics/[slug] - Get topic by slug
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const db = await getDb();

    const topic = await db.collection('topics').findOne(
      { slug },
      { projection: { _id: 0 } }
    );

    if (!topic) {
      return NextResponse.json({ error: 'Topic not found' }, { status: 404 });
    }

    // Get questions in topic
    const questions = await db.collection('questions')
      .find({ 'topic.slug': slug, is_deleted: { $ne: true } }, { projection: { _id: 0 } })
      .sort({ created_at: -1 })
      .limit(20)
      .toArray();

    // Get top contributors
    const topContributors = await db.collection('questions').aggregate([
      { $match: { 'topic.slug': slug, is_deleted: { $ne: true } } },
      { $group: { _id: '$user_id', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]).toArray();

    const contributorIds = topContributors.map(c => c._id);
    const contributors = await db.collection('users')
      .find({ user_id: { $in: contributorIds } }, { projection: { _id: 0, password: 0 } })
      .toArray();

    return NextResponse.json({
      topic,
      questions,
      topContributors: contributors.map(c => ({
        username: c.username,
        avatar_url: c.avatar_url,
        reputation: c.reputation,
        question_count: topContributors.find(tc => tc._id === c.user_id)?.count || 0
      }))
    });
  } catch (error) {
    console.error('Topic fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch topic' }, { status: 500 });
  }
}
