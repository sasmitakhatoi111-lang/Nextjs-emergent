import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// Feed types
type FeedType = 'for-you' | 'following' | 'explore' | 'community';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = (searchParams.get('type') || 'explore') as FeedType;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    const db = await getDb();
    const user = await getCurrentUser();

    let items: any[] = [];
    let hasMore = false;
    let message = '';

    switch (type) {
      case 'for-you':
        // Personalized feed: mix of followed topics + trending + recent activity
        if (user) {
          const followedTopics = user.followed_topics || [];
          
          if (followedTopics.length > 0) {
            // Get a mix: 60% from followed topics, 40% trending/new
            const followedLimit = Math.ceil(limit * 0.6);
            const trendingLimit = limit - followedLimit;
            
            // Questions from followed topics (newest first)
            const followedQuestions = await db.collection('questions')
              .find({
                is_deleted: { $ne: true },
                'topic.slug': { $in: followedTopics }
              }, { projection: { _id: 0 } })
              .sort({ created_at: -1 })
              .skip(Math.floor(skip * 0.6))
              .limit(followedLimit + 1)
              .toArray();

            // Trending questions NOT in followed topics (for discovery)
            const trendingQuestions = await getPersonalizedTrending(
              db, 
              followedTopics,
              Math.floor(skip * 0.4),
              trendingLimit + 1
            );

            // Merge and dedupe
            const seenIds = new Set<string>();
            const merged: any[] = [];
            
            // Interleave: 2 followed, 1 trending
            let fIdx = 0, tIdx = 0;
            while (merged.length < limit && (fIdx < followedQuestions.length || tIdx < trendingQuestions.length)) {
              // Add 2 from followed
              for (let i = 0; i < 2 && fIdx < followedQuestions.length; i++) {
                const q = followedQuestions[fIdx++];
                if (!seenIds.has(q.question_id)) {
                  seenIds.add(q.question_id);
                  merged.push({ ...q, feed_source: 'following' });
                }
              }
              // Add 1 from trending
              if (tIdx < trendingQuestions.length && merged.length < limit) {
                const q = trendingQuestions[tIdx++];
                if (!seenIds.has(q.question_id)) {
                  seenIds.add(q.question_id);
                  merged.push({ ...q, feed_source: 'discover' });
                }
              }
            }

            hasMore = followedQuestions.length > followedLimit || trendingQuestions.length > trendingLimit;
            items = merged.slice(0, limit);
          } else {
            // No followed topics - show trending with a prompt
            items = await getTrendingContent(db, skip, limit + 1);
            hasMore = items.length > limit;
            items = items.slice(0, limit);
            message = 'Follow topics to personalize your feed!';
          }
        } else {
          // For non-authenticated users, show trending
          items = await getTrendingContent(db, skip, limit + 1);
          hasMore = items.length > limit;
          items = items.slice(0, limit);
          message = 'Sign in to personalize your feed';
        }
        break;

      case 'following':
        // Content from followed users and topics
        if (user) {
          const followedTopics = user.followed_topics || [];
          
          if (followedTopics.length > 0) {
            const questions = await db.collection('questions')
              .find({
                is_deleted: { $ne: true },
                'topic.slug': { $in: followedTopics }
              }, { projection: { _id: 0 } })
              .sort({ created_at: -1 })
              .skip(skip)
              .limit(limit + 1)
              .toArray();

            hasMore = questions.length > limit;
            items = questions.slice(0, limit);
          } else {
            message = 'Follow topics to see content here. Start by browsing popular topics!';
          }
        } else {
          message = 'Please login to see content from users and topics you follow.';
        }
        break;

      case 'explore':
        // Discovery feed - mix of recent and popular content
        const exploreQuestions = await db.collection('questions')
          .find({ is_deleted: { $ne: true } }, { projection: { _id: 0 } })
          .sort({ created_at: -1 })
          .skip(skip)
          .limit(limit + 1)
          .toArray();

        hasMore = exploreQuestions.length > limit;
        items = exploreQuestions.slice(0, limit);
        break;

      case 'community':
        // Trending/hot content based on engagement
        items = await getTrendingContent(db, skip, limit + 1);
        hasMore = items.length > limit;
        items = items.slice(0, limit);
        break;
    }

    // Enrich items with user data
    const userIds = [...new Set(items.map(q => q.user_id))];
    const users = await db.collection('users')
      .find({ user_id: { $in: userIds } }, { projection: { _id: 0, password: 0 } })
      .toArray();
    const userMap = new Map(users.map(u => [u.user_id, u]));

    const enrichedItems = items.map(item => ({
      ...item,
      content_type: 'question',
      id: item.question_id,
      author: userMap.get(item.user_id) ? {
        username: userMap.get(item.user_id)?.username,
        avatar_url: userMap.get(item.user_id)?.avatar_url,
        total_reputation: userMap.get(item.user_id)?.reputation
      } : null
    }));

    return NextResponse.json({
      items: enrichedItems,
      has_more: hasMore,
      page,
      message: message || undefined
    });

  } catch (error) {
    console.error('Feed API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch feed' },
      { status: 500 }
    );
  }
}

// Helper: Get trending content sorted by engagement score
async function getTrendingContent(db: any, skip: number, limit: number) {
  // Calculate a simple engagement score: likes + answers*2 + views*0.1
  // Recent content gets a boost
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const questions = await db.collection('questions').aggregate([
    { $match: { is_deleted: { $ne: true } } },
    {
      $addFields: {
        engagement_score: {
          $add: [
            { $ifNull: ['$like_count', 0] },
            { $multiply: [{ $ifNull: ['$answer_count', 0] }, 2] },
            { $multiply: [{ $ifNull: ['$view_count', 0] }, 0.1] },
            // Recency boost
            {
              $cond: {
                if: { $gte: ['$created_at', sevenDaysAgo] },
                then: 10,
                else: 0
              }
            }
          ]
        }
      }
    },
    { $sort: { engagement_score: -1, created_at: -1 } },
    { $skip: skip },
    { $limit: limit },
    { $project: { _id: 0 } }
  ]).toArray();

  return questions;
}

// Helper: Get trending content excluding followed topics (for discovery)
async function getPersonalizedTrending(
  db: any, 
  excludeTopicSlugs: string[], 
  skip: number, 
  limit: number
) {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const questions = await db.collection('questions').aggregate([
    { 
      $match: { 
        is_deleted: { $ne: true },
        // Exclude already followed topics for discovery
        $or: [
          { 'topic.slug': { $nin: excludeTopicSlugs } },
          { topic: null }
        ]
      } 
    },
    {
      $addFields: {
        engagement_score: {
          $add: [
            { $ifNull: ['$like_count', 0] },
            { $multiply: [{ $ifNull: ['$answer_count', 0] }, 2] },
            { $multiply: [{ $ifNull: ['$view_count', 0] }, 0.1] },
            {
              $cond: {
                if: { $gte: ['$created_at', sevenDaysAgo] },
                then: 15, // Higher recency boost for discovery
                else: 0
              }
            }
          ]
        }
      }
    },
    { $sort: { engagement_score: -1, created_at: -1 } },
    { $skip: skip },
    { $limit: limit },
    { $project: { _id: 0 } }
  ]).toArray();

  return questions;
}
