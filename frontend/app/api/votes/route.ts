import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

// Vote types
type VoteType = 'up' | 'down';
type TargetType = 'question' | 'answer';

interface VoteRecord {
  vote_id: string;
  user_id: string;
  target_type: TargetType;
  target_id: string;
  vote_type: VoteType;
  created_at: Date;
}

// GET /api/votes - Check user's vote on a target
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    
    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('type') as TargetType;
    const targetId = searchParams.get('target_id');

    if (!targetType || !targetId) {
      return NextResponse.json({ error: 'Type and target_id required' }, { status: 400 });
    }

    const db = await getDb();
    const collection = targetType === 'question' ? 'questions' : 'answers';
    const idField = targetType === 'question' ? 'question_id' : 'answer_id';

    // Get current vote counts
    const target = await db.collection(collection).findOne(
      { [idField]: targetId },
      { projection: { upvote_count: 1, downvote_count: 1, like_count: 1 } }
    );

    if (!target) {
      return NextResponse.json({ error: 'Target not found' }, { status: 404 });
    }

    // Calculate score (upvotes - downvotes, fallback to like_count for backwards compat)
    const upvotes = target.upvote_count || target.like_count || 0;
    const downvotes = target.downvote_count || 0;
    const score = upvotes - downvotes;

    if (!user) {
      return NextResponse.json({ 
        user_vote: null,
        upvotes,
        downvotes,
        score
      });
    }

    // Get user's vote
    const vote = await db.collection('votes').findOne({
      user_id: user.user_id,
      target_type: targetType,
      target_id: targetId
    });

    return NextResponse.json({ 
      user_vote: vote?.vote_type || null,
      upvotes,
      downvotes,
      score
    });
  } catch (error) {
    console.error('Vote check error:', error);
    return NextResponse.json({ error: 'Failed to check vote status' }, { status: 500 });
  }
}

// POST /api/votes - Cast or change vote
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Please login to vote' }, { status: 401 });
    }

    const body = await request.json();
    const { target_type, target_id, vote_type } = body;

    if (!target_type || !target_id || !vote_type) {
      return NextResponse.json({ error: 'target_type, target_id, and vote_type required' }, { status: 400 });
    }

    if (!['question', 'answer'].includes(target_type)) {
      return NextResponse.json({ error: 'Invalid target type' }, { status: 400 });
    }

    if (!['up', 'down'].includes(vote_type)) {
      return NextResponse.json({ error: 'Invalid vote type (use "up" or "down")' }, { status: 400 });
    }

    const db = await getDb();
    const collection = target_type === 'question' ? 'questions' : 'answers';
    const idField = target_type === 'question' ? 'question_id' : 'answer_id';

    // Check target exists
    const target = await db.collection(collection).findOne({ [idField]: target_id });
    if (!target) {
      return NextResponse.json({ error: `${target_type} not found` }, { status: 404 });
    }

    // Prevent self-voting
    if (target.user_id === user.user_id) {
      return NextResponse.json({ error: 'Cannot vote on your own content' }, { status: 400 });
    }

    // Check existing vote
    const existingVote = await db.collection('votes').findOne({
      user_id: user.user_id,
      target_type,
      target_id
    });

    const now = new Date();
    let reputationChange = 0;
    let newUserVote: VoteType | null = null;

    // Initialize vote counts if not present (migration from old system)
    if (target.upvote_count === undefined) {
      await db.collection(collection).updateOne(
        { [idField]: target_id },
        { 
          $set: { 
            upvote_count: target.like_count || 0,
            downvote_count: 0
          }
        }
      );
    }

    if (existingVote) {
      if (existingVote.vote_type === vote_type) {
        // Same vote type - remove vote (toggle off)
        await db.collection('votes').deleteOne({ vote_id: existingVote.vote_id });
        
        if (vote_type === 'up') {
          await db.collection(collection).updateOne(
            { [idField]: target_id },
            { $inc: { upvote_count: -1, like_count: -1 } }
          );
          reputationChange = -10;
        } else {
          await db.collection(collection).updateOne(
            { [idField]: target_id },
            { $inc: { downvote_count: -1 } }
          );
          reputationChange = 5; // Restore rep that was taken
        }
        
        newUserVote = null;
      } else {
        // Different vote type - switch vote
        await db.collection('votes').updateOne(
          { vote_id: existingVote.vote_id },
          { $set: { vote_type, created_at: now } }
        );

        if (vote_type === 'up') {
          // Switching from down to up
          await db.collection(collection).updateOne(
            { [idField]: target_id },
            { $inc: { upvote_count: 1, downvote_count: -1, like_count: 1 } }
          );
          reputationChange = 15; // +10 for upvote, +5 for removing downvote
        } else {
          // Switching from up to down
          await db.collection(collection).updateOne(
            { [idField]: target_id },
            { $inc: { upvote_count: -1, downvote_count: 1, like_count: -1 } }
          );
          reputationChange = -15; // -10 for removing upvote, -5 for downvote
        }
        
        newUserVote = vote_type;
      }
    } else {
      // New vote
      await db.collection('votes').insertOne({
        vote_id: `vote_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
        user_id: user.user_id,
        target_type,
        target_id,
        vote_type,
        created_at: now
      });

      if (vote_type === 'up') {
        await db.collection(collection).updateOne(
          { [idField]: target_id },
          { $inc: { upvote_count: 1, like_count: 1 } }
        );
        reputationChange = 10;
      } else {
        await db.collection(collection).updateOne(
          { [idField]: target_id },
          { $inc: { downvote_count: 1 } }
        );
        reputationChange = -5;
      }
      
      newUserVote = vote_type;
    }

    // Apply reputation change
    if (reputationChange !== 0) {
      await db.collection('users').updateOne(
        { user_id: target.user_id },
        { $inc: { reputation: reputationChange } }
      );

      // Record reputation event
      if (reputationChange !== 0) {
        await db.collection('reputation_events').insertOne({
          event_id: `rep_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
          user_id: target.user_id,
          event_type: reputationChange > 0 ? 'receive_upvote' : 'receive_downvote',
          points: reputationChange,
          reference_id: target_id,
          reference_type: target_type,
          voter_id: user.user_id,
          created_at: now
        });
      }
    }

    // Get updated counts
    const updatedTarget = await db.collection(collection).findOne(
      { [idField]: target_id },
      { projection: { upvote_count: 1, downvote_count: 1, like_count: 1 } }
    );

    const upvotes = updatedTarget?.upvote_count || updatedTarget?.like_count || 0;
    const downvotes = updatedTarget?.downvote_count || 0;
    const score = upvotes - downvotes;

    return NextResponse.json({
      success: true,
      user_vote: newUserVote,
      upvotes,
      downvotes,
      score
    });

  } catch (error) {
    console.error('Vote error:', error);
    return NextResponse.json({ error: 'Failed to vote' }, { status: 500 });
  }
}
