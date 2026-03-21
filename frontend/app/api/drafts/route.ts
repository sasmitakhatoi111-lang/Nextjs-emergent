import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// GET /api/drafts - Get user's drafts
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const db = await getDb();
    
    const drafts = await db.collection('drafts')
      .find(
        { user_id: user.user_id, is_deleted: { $ne: true } },
        { projection: { _id: 0 } }
      )
      .sort({ updated_at: -1 })
      .limit(20)
      .toArray();

    return NextResponse.json({ drafts });
  } catch (error) {
    console.error('Get drafts error:', error);
    return NextResponse.json({ error: 'Failed to get drafts' }, { status: 500 });
  }
}

// POST /api/drafts - Create or update a draft
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { draft_id, title, content, topic_id, tags, type = 'question' } = await request.json();

    const db = await getDb();
    const now = new Date();

    if (draft_id) {
      // Update existing draft
      const result = await db.collection('drafts').updateOne(
        { draft_id, user_id: user.user_id },
        {
          $set: {
            title: title || '',
            content: content || '',
            topic_id: topic_id || null,
            tags: tags || [],
            updated_at: now
          }
        }
      );

      if (result.matchedCount === 0) {
        return NextResponse.json({ error: 'Draft not found' }, { status: 404 });
      }

      return NextResponse.json({ 
        message: 'Draft saved',
        draft_id 
      });
    } else {
      // Create new draft
      const newDraftId = `draft_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      await db.collection('drafts').insertOne({
        draft_id: newDraftId,
        user_id: user.user_id,
        type,
        title: title || '',
        content: content || '',
        topic_id: topic_id || null,
        tags: tags || [],
        is_deleted: false,
        created_at: now,
        updated_at: now
      });

      return NextResponse.json({ 
        message: 'Draft created',
        draft_id: newDraftId 
      }, { status: 201 });
    }
  } catch (error) {
    console.error('Save draft error:', error);
    return NextResponse.json({ error: 'Failed to save draft' }, { status: 500 });
  }
}

// DELETE /api/drafts - Delete a draft
export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const draft_id = searchParams.get('draft_id');

    if (!draft_id) {
      return NextResponse.json({ error: 'Draft ID required' }, { status: 400 });
    }

    const db = await getDb();
    
    const result = await db.collection('drafts').updateOne(
      { draft_id, user_id: user.user_id },
      { $set: { is_deleted: true, deleted_at: new Date() } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Draft not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Draft deleted' });
  } catch (error) {
    console.error('Delete draft error:', error);
    return NextResponse.json({ error: 'Failed to delete draft' }, { status: 500 });
  }
}
