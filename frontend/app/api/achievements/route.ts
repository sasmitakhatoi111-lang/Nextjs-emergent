import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

// Achievement definitions
const ACHIEVEMENTS = {
  first_question: { name: 'Curious Mind', description: 'Asked your first question', icon: '❓', points: 10 },
  first_answer: { name: 'Helping Hand', description: 'Answered your first question', icon: '💬', points: 10 },
  first_accepted: { name: 'Problem Solver', description: 'Had an answer accepted', icon: '✅', points: 25 },
  ten_questions: { name: 'Inquisitive', description: 'Asked 10 questions', icon: '🔍', points: 50 },
  ten_answers: { name: 'Contributor', description: 'Answered 10 questions', icon: '📝', points: 50 },
  hundred_reputation: { name: 'Rising Star', description: 'Earned 100 reputation', icon: '⭐', points: 25 },
  five_hundred_reputation: { name: 'Expert', description: 'Earned 500 reputation', icon: '🏅', points: 50 },
  thousand_reputation: { name: 'Legend', description: 'Earned 1000 reputation', icon: '🏆', points: 100 },
  five_accepted: { name: 'Trusted Advisor', description: 'Had 5 answers accepted', icon: '🎯', points: 75 },
  ten_accepted: { name: 'Sage', description: 'Had 10 answers accepted', icon: '🧙', points: 150 },
  first_like: { name: 'Appreciated', description: 'Received your first upvote', icon: '👍', points: 5 },
  fifty_likes: { name: 'Popular', description: 'Received 50 upvotes', icon: '🌟', points: 50 },
  first_comment: { name: 'Conversationalist', description: 'Left your first comment', icon: '💭', points: 5 },
};

// GET /api/achievements - Get user achievements
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const db = await getDb();

    // Get user's earned achievements
    const earnedAchievements = await db.collection('user_achievements')
      .find({ user_id: user.user_id }, { projection: { _id: 0 } })
      .toArray();

    const earnedIds = new Set(earnedAchievements.map(a => a.achievement_id));

    // Build full achievement list with earned status
    const achievements = Object.entries(ACHIEVEMENTS).map(([id, achievement]) => ({
      achievement_id: id,
      ...achievement,
      earned: earnedIds.has(id),
      earned_at: earnedAchievements.find(a => a.achievement_id === id)?.earned_at || null
    }));

    // Calculate stats
    const stats = {
      total: Object.keys(ACHIEVEMENTS).length,
      earned: earnedAchievements.length,
      totalPoints: earnedAchievements.reduce((sum, a) => {
        const achievement = ACHIEVEMENTS[a.achievement_id as keyof typeof ACHIEVEMENTS];
        return sum + (achievement?.points || 0);
      }, 0)
    };

    return NextResponse.json({ achievements, stats });
  } catch (error) {
    console.error('Achievements fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch achievements' }, { status: 500 });
  }
}

// POST /api/achievements/check - Check and award achievements
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const db = await getDb();
    const newAchievements: string[] = [];

    // Get user stats
    const questionCount = await db.collection('questions').countDocuments({ 
      user_id: user.user_id, 
      is_deleted: { $ne: true } 
    });
    const answerCount = await db.collection('answers').countDocuments({ 
      user_id: user.user_id, 
      is_deleted: { $ne: true } 
    });
    const acceptedCount = await db.collection('answers').countDocuments({ 
      user_id: user.user_id, 
      is_accepted: true,
      is_deleted: { $ne: true } 
    });
    const totalLikes = await db.collection('likes').countDocuments({
      target_id: { $in: await getTargetIds(db, user.user_id) }
    });
    const commentCount = await db.collection('comments').countDocuments({
      user_id: user.user_id,
      is_deleted: { $ne: true }
    });

    // Check each achievement
    const achievementsToCheck = [
      { id: 'first_question', condition: questionCount >= 1 },
      { id: 'first_answer', condition: answerCount >= 1 },
      { id: 'first_accepted', condition: acceptedCount >= 1 },
      { id: 'ten_questions', condition: questionCount >= 10 },
      { id: 'ten_answers', condition: answerCount >= 10 },
      { id: 'hundred_reputation', condition: user.reputation >= 100 },
      { id: 'five_hundred_reputation', condition: user.reputation >= 500 },
      { id: 'thousand_reputation', condition: user.reputation >= 1000 },
      { id: 'five_accepted', condition: acceptedCount >= 5 },
      { id: 'ten_accepted', condition: acceptedCount >= 10 },
      { id: 'first_like', condition: totalLikes >= 1 },
      { id: 'fifty_likes', condition: totalLikes >= 50 },
      { id: 'first_comment', condition: commentCount >= 1 },
    ];

    for (const check of achievementsToCheck) {
      if (check.condition) {
        const existing = await db.collection('user_achievements').findOne({
          user_id: user.user_id,
          achievement_id: check.id
        });

        if (!existing) {
          await db.collection('user_achievements').insertOne({
            user_achievement_id: `ua_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
            user_id: user.user_id,
            achievement_id: check.id,
            earned_at: new Date()
          });
          newAchievements.push(check.id);

          // Create notification
          const achievement = ACHIEVEMENTS[check.id as keyof typeof ACHIEVEMENTS];
          if (achievement) {
            await db.collection('notifications').insertOne({
              notification_id: `n_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
              user_id: user.user_id,
              type: 'achievement',
              title: `Achievement Unlocked: ${achievement.name}`,
              message: achievement.description,
              link: '/achievements',
              is_read: false,
              created_at: new Date()
            });
          }
        }
      }
    }

    return NextResponse.json({ newAchievements });
  } catch (error) {
    console.error('Achievement check error:', error);
    return NextResponse.json({ error: 'Failed to check achievements' }, { status: 500 });
  }
}

async function getTargetIds(db: any, userId: string): Promise<string[]> {
  const questions = await db.collection('questions')
    .find({ user_id: userId }, { projection: { question_id: 1 } })
    .toArray();
  const answers = await db.collection('answers')
    .find({ user_id: userId }, { projection: { answer_id: 1 } })
    .toArray();
  
  return [
    ...questions.map((q: any) => q.question_id),
    ...answers.map((a: any) => a.answer_id)
  ];
}
