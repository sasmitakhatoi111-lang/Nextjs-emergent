import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

// GET /api/admin/topics - Get all topics (admin)
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.is_admin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const db = await getDb();
    const topics = await db.collection('topics')
      .find({}, { projection: { _id: 0 } })
      .sort({ question_count: -1 })
      .toArray();

    return NextResponse.json({ topics });
  } catch (error) {
    console.error('Admin topics error:', error);
    return NextResponse.json({ error: 'Failed to fetch topics' }, { status: 500 });
  }
}

// POST /api/admin/topics - Create topic (admin)
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.is_admin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { name, slug, description, icon, color, is_featured } = body;

    if (!name || !slug) {
      return NextResponse.json({ error: 'Name and slug required' }, { status: 400 });
    }

    const db = await getDb();

    // Check slug uniqueness
    const existing = await db.collection('topics').findOne({ slug });
    if (existing) {
      return NextResponse.json({ error: 'Topic with this slug already exists' }, { status: 400 });
    }

    const topic = {
      topic_id: `topic_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
      name,
      slug,
      description: description || '',
      icon: icon || '💬',
      color: color || '#f3e8ff',
      question_count: 0,
      follower_count: 0,
      is_featured: is_featured || false,
      created_at: new Date()
    };

    await db.collection('topics').insertOne(topic);

    return NextResponse.json({ topic }, { status: 201 });
  } catch (error) {
    console.error('Admin topic create error:', error);
    return NextResponse.json({ error: 'Failed to create topic' }, { status: 500 });
  }
}

// PUT /api/admin/topics - Update topic (admin)
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.is_admin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { topic_id, name, description, icon, color, is_featured } = body;

    if (!topic_id) {
      return NextResponse.json({ error: 'Topic ID required' }, { status: 400 });
    }

    const db = await getDb();

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (icon !== undefined) updateData.icon = icon;
    if (color !== undefined) updateData.color = color;
    if (is_featured !== undefined) updateData.is_featured = is_featured;

    await db.collection('topics').updateOne(
      { topic_id },
      { $set: updateData }
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Admin topic update error:', error);
    return NextResponse.json({ error: 'Failed to update topic' }, { status: 500 });
  }
}

// DELETE /api/admin/topics - Delete topic (admin)
export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.is_admin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const topicId = searchParams.get('topic_id');

    if (!topicId) {
      return NextResponse.json({ error: 'Topic ID required' }, { status: 400 });
    }

    const db = await getDb();
    await db.collection('topics').deleteOne({ topic_id: topicId });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Admin topic delete error:', error);
    return NextResponse.json({ error: 'Failed to delete topic' }, { status: 500 });
  }
}
