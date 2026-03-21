"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  MessageSquare,
  HelpCircle,
  User,
  Clock,
  ChevronLeft,
  Loader2
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';
import Link from 'next/link';

interface Report {
  report_id: string;
  reporter_id: string;
  target_type: string;
  target_id: string;
  reason: string;
  details: string;
  status: string;
  created_at: string;
  reporter?: {
    user_id: string;
    username: string;
    avatar_url?: string;
  };
}

const REASON_LABELS: Record<string, string> = {
  spam: 'Spam',
  harassment: 'Harassment',
  hate_speech: 'Hate Speech',
  misinformation: 'Misinformation',
  inappropriate: 'Inappropriate',
  copyright: 'Copyright',
  other: 'Other',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  under_review: 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800',
  dismissed: 'bg-gray-100 text-gray-800',
};

export default function ModerationQueuePage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && (!user || !user.is_admin)) {
      router.push('/');
      return;
    }
    
    if (user?.is_admin) {
      fetchReports();
    }
  }, [user, authLoading, filter]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/reports?status=${filter}`, {
        credentials: 'include',
      });
      
      if (response.ok) {
        const data = await response.json();
        setReports(data.reports);
      }
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (reportId: string, status: string, action?: string) => {
    setProcessingId(reportId);
    try {
      const response = await fetch(`/api/reports/${reportId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status, action }),
      });

      if (response.ok) {
        toast.success(`Report ${status === 'resolved' ? 'resolved' : 'dismissed'}`);
        fetchReports();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to update report');
      }
    } catch (error) {
      toast.error('Failed to update report');
    } finally {
      setProcessingId(null);
    }
  };

  const getTargetIcon = (type: string) => {
    switch (type) {
      case 'question': return HelpCircle;
      case 'answer': return MessageSquare;
      case 'comment': return MessageSquare;
      case 'user': return User;
      default: return AlertTriangle;
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!user?.is_admin) {
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8" data-testid="moderation-queue-page">
      <div className="mb-6">
        <Link href="/admin" className="inline-flex items-center text-gray-600 hover:text-purple-600 mb-4">
          <ChevronLeft className="h-4 w-4 mr-1" />
          Back to Admin
        </Link>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Shield className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Moderation Queue</h1>
              <p className="text-gray-600">Review and manage reported content</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {['pending', 'under_review', 'resolved', 'dismissed', 'all'].map((status) => (
          <Button
            key={status}
            variant={filter === status ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter(status)}
          >
            {status.replace('_', ' ').charAt(0).toUpperCase() + status.replace('_', ' ').slice(1)}
          </Button>
        ))}
      </div>

      {/* Reports List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </div>
      ) : reports.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium">No reports to review</h3>
            <p className="text-gray-600">All caught up! Check back later.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const TargetIcon = getTargetIcon(report.target_type);
            return (
              <Card key={report.report_id} data-testid={`report-card-${report.report_id}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 bg-gray-100 rounded-lg">
                          <TargetIcon className="h-5 w-5 text-gray-600" />
                        </div>
                        <div>
                          <span className="font-medium capitalize">{report.target_type}</span>
                          <Badge className={`ml-2 ${STATUS_COLORS[report.status]}`}>
                            {report.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>

                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-orange-500" />
                          <span className="font-medium">Reason:</span>
                          <span>{REASON_LABELS[report.reason] || report.reason}</span>
                        </div>
                        
                        {report.details && (
                          <p className="text-gray-600 bg-gray-50 p-3 rounded-lg">
                            {report.details}
                          </p>
                        )}

                        <div className="flex items-center gap-4 text-gray-500">
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {formatDate(report.created_at)}
                          </div>
                          {report.reporter && (
                            <div className="flex items-center gap-2">
                              <span>Reported by:</span>
                              <Avatar className="h-5 w-5">
                                <AvatarImage src={report.reporter.avatar_url} />
                                <AvatarFallback>{report.reporter.username[0]?.toUpperCase()}</AvatarFallback>
                              </Avatar>
                              <span>@{report.reporter.username}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {report.status === 'pending' && (
                      <div className="flex flex-col gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleAction(report.report_id, 'resolved', 'warn')}
                          disabled={processingId === report.report_id}
                        >
                          {processingId === report.report_id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Warn User
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleAction(report.report_id, 'resolved', 'delete')}
                          disabled={processingId === report.report_id}
                        >
                          Delete Content
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAction(report.report_id, 'dismissed')}
                          disabled={processingId === report.report_id}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
