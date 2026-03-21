import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

// PATCH /api/reports/[reportId] - Update report status (admin only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ reportId: string }> }
) {
  try {
    const user = await getCurrentUser();
    
    if (!user || !user.is_admin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { reportId } = await params;
    const { status, resolution, action } = await request.json();

    const validStatuses = ['pending', 'under_review', 'resolved', 'dismissed'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const db = await getDb();

    // Get the report
    const report = await db.collection('reports').findOne({ report_id: reportId });
    
    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    // Update the report
    const updateData: Record<string, unknown> = {
      status,
      updated_at: new Date()
    };

    if (status === 'resolved' || status === 'dismissed') {
      updateData.resolution = resolution || '';
      updateData.resolved_by = user.user_id;
      updateData.resolved_at = new Date();
    }

    await db.collection('reports').updateOne(
      { report_id: reportId },
      { $set: updateData }
    );

    // Take action on the content if specified
    if (action && status === 'resolved') {
      const targetCollection = report.target_type === 'user' ? 'users' : 
                              report.target_type === 'question' ? 'questions' :
                              report.target_type === 'answer' ? 'answers' : 'comments';
      const targetIdField = report.target_type === 'user' ? 'user_id' : `${report.target_type}_id`;

      if (action === 'delete') {
        await db.collection(targetCollection).updateOne(
          { [targetIdField]: report.target_id },
          { $set: { is_deleted: true, deleted_at: new Date(), deleted_reason: 'community_guidelines_violation' } }
        );
      } else if (action === 'warn' && report.target_type !== 'user') {
        // Get content author and send warning notification
        const content = await db.collection(targetCollection).findOne({ [targetIdField]: report.target_id });
        if (content && content.author_id) {
          await db.collection('notifications').insertOne({
            notification_id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            user_id: content.author_id,
            type: 'warning',
            message: `Your ${report.target_type} has been flagged for violating community guidelines. Please review our guidelines to avoid further action.`,
            link: '/community-guidelines',
            is_read: false,
            created_at: new Date()
          });
        }
      } else if (action === 'ban' && report.target_type === 'user') {
        await db.collection('users').updateOne(
          { user_id: report.target_id },
          { $set: { is_banned: true, banned_at: new Date(), banned_by: user.user_id } }
        );
      }
    }

    return NextResponse.json({ 
      message: 'Report updated successfully',
      report_id: reportId
    });
  } catch (error) {
    console.error('Update report error:', error);
    return NextResponse.json({ error: 'Failed to update report' }, { status: 500 });
  }
}
