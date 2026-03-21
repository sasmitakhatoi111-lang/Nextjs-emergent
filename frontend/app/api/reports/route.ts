import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

// POST /api/reports - Create a new report
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { target_type, target_id, reason, details } = await request.json();

    // Validate input
    const validTypes = ['question', 'answer', 'comment', 'user'];
    if (!validTypes.includes(target_type)) {
      return NextResponse.json({ error: 'Invalid target type' }, { status: 400 });
    }

    const validReasons = [
      'spam',
      'harassment',
      'hate_speech',
      'misinformation',
      'inappropriate',
      'copyright',
      'other'
    ];
    if (!validReasons.includes(reason)) {
      return NextResponse.json({ error: 'Invalid reason' }, { status: 400 });
    }

    if (!target_id) {
      return NextResponse.json({ error: 'Target ID is required' }, { status: 400 });
    }

    const db = await getDb();

    // Check if user already reported this content
    const existingReport = await db.collection('reports').findOne({
      reporter_id: user.user_id,
      target_type,
      target_id,
      status: { $in: ['pending', 'under_review'] }
    });

    if (existingReport) {
      return NextResponse.json({ error: 'You have already reported this content' }, { status: 400 });
    }

    // Create the report
    const report = {
      report_id: `report_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
      reporter_id: user.user_id,
      target_type,
      target_id,
      reason,
      details: details || '',
      status: 'pending', // pending, under_review, resolved, dismissed
      resolution: null,
      resolved_by: null,
      resolved_at: null,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db.collection('reports').insertOne(report);

    // Update report count on the target (for quick filtering)
    const targetCollection = target_type === 'user' ? 'users' : 
                            target_type === 'question' ? 'questions' :
                            target_type === 'answer' ? 'answers' : 'comments';
    const targetIdField = target_type === 'user' ? 'user_id' : `${target_type}_id`;

    await db.collection(targetCollection).updateOne(
      { [targetIdField]: target_id },
      { $inc: { report_count: 1 } }
    );

    return NextResponse.json({ 
      message: 'Report submitted successfully',
      report_id: report.report_id 
    }, { status: 201 });
  } catch (error) {
    console.error('Create report error:', error);
    return NextResponse.json({ error: 'Failed to create report' }, { status: 500 });
  }
}

// GET /api/reports - Get reports (admin only)
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    
    if (!user || !user.is_admin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'pending';
    const target_type = searchParams.get('type');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const skip = (page - 1) * limit;

    const db = await getDb();

    // Build query
    const query: Record<string, unknown> = {};
    if (status !== 'all') {
      query.status = status;
    }
    if (target_type) {
      query.target_type = target_type;
    }

    // Get reports with pagination
    const [reports, total] = await Promise.all([
      db.collection('reports')
        .find(query, { projection: { _id: 0 } })
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      db.collection('reports').countDocuments(query)
    ]);

    // Get reporter info
    const reporterIds = [...new Set(reports.map(r => r.reporter_id))];
    const reporters = await db.collection('users')
      .find({ user_id: { $in: reporterIds } }, { projection: { _id: 0, user_id: 1, username: 1, avatar_url: 1 } })
      .toArray();
    const reporterMap = Object.fromEntries(reporters.map(r => [r.user_id, r]));

    // Enrich reports with reporter info
    const enrichedReports = reports.map(report => ({
      ...report,
      reporter: reporterMap[report.reporter_id] || null
    }));

    return NextResponse.json({
      reports: enrichedReports,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Get reports error:', error);
    return NextResponse.json({ error: 'Failed to get reports' }, { status: 500 });
  }
}
