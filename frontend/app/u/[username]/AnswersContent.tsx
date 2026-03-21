"use client";

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RichTextEditor } from '@/components/editor/RichTextEditor';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { 
  Pencil, 
  Trash2, 
  CheckCircle, 
  ThumbsUp,
  Loader2
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Answer {
  answer_id: string;
  content: string;
  like_count: number;
  is_accepted: boolean;
  created_at: string;
  question?: {
    title: string;
    slug: string;
    question_id: string;
  };
}

interface AnswersContentProps {
  profileUserId: string;
  answers: Answer[];
}

export function AnswersContent({ profileUserId, answers: initialAnswers }: AnswersContentProps) {
  const { user } = useAuth();
  const router = useRouter();
  const isOwner = user?.user_id === profileUserId;

  const [answers, setAnswers] = useState(initialAnswers);

  // Edit Answer State
  const [editingAnswer, setEditingAnswer] = useState<Answer | null>(null);
  const [editAnswerContent, setEditAnswerContent] = useState('');
  const [isSavingAnswer, setIsSavingAnswer] = useState(false);

  // Delete Answer State
  const [deletingAnswer, setDeletingAnswer] = useState<Answer | null>(null);
  const [isDeletingAnswer, setIsDeletingAnswer] = useState(false);

  // Edit Answer Handlers
  const openEditAnswer = (answer: Answer) => {
    setEditingAnswer(answer);
    setEditAnswerContent(answer.content);
  };

  const handleSaveAnswer = async () => {
    if (!editingAnswer) return;

    const plainContent = editAnswerContent.replace(/<[^>]*>/g, '');
    if (plainContent.length < 30) {
      toast.error('Content must be at least 30 characters');
      return;
    }

    setIsSavingAnswer(true);
    try {
      const res = await fetch(`/api/answers/${editingAnswer.answer_id}/edit`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: editAnswerContent
        }),
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update answer');
      }

      // Update local state
      setAnswers(answers.map(a => 
        a.answer_id === editingAnswer.answer_id 
          ? { ...a, content: editAnswerContent }
          : a
      ));

      toast.success('Answer updated successfully');
      setEditingAnswer(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update answer');
    } finally {
      setIsSavingAnswer(false);
    }
  };

  // Delete Answer Handlers
  const handleDeleteAnswer = async () => {
    if (!deletingAnswer) return;

    setIsDeletingAnswer(true);
    try {
      const res = await fetch(`/api/answers/${deletingAnswer.answer_id}/edit`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete answer');
      }

      // Remove from local state
      setAnswers(answers.filter(a => a.answer_id !== deletingAnswer.answer_id));

      toast.success('Answer deleted successfully');
      setDeletingAnswer(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete answer');
    } finally {
      setIsDeletingAnswer(false);
    }
  };

  return (
    <>
      <div className="space-y-4">
        {answers.length > 0 ? (
          answers.map((answer) => (
            <div 
              key={answer.answer_id} 
              className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4"
              data-testid={`profile-answer-${answer.answer_id}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {answer.is_accepted && (
                    <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    {answer.question && (
                      <Link 
                        href={`/q/${answer.question.slug}`}
                        className="font-medium text-gray-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400 line-clamp-1"
                      >
                        {answer.question.title}
                      </Link>
                    )}
                    <div 
                      className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2"
                      dangerouslySetInnerHTML={{ __html: answer.content }}
                    />
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-1">
                        <ThumbsUp className="h-3.5 w-3.5" />
                        {answer.like_count}
                      </span>
                      <span>{formatDate(answer.created_at)}</span>
                      {answer.is_accepted && (
                        <Badge variant="default" className="bg-green-500">Accepted</Badge>
                      )}
                    </div>
                  </div>
                </div>

                {isOwner && (
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditAnswer(answer)}
                      data-testid={`edit-answer-${answer.answer_id}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingAnswer(answer)}
                      className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                      data-testid={`delete-answer-${answer.answer_id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
            <CheckCircle className="h-12 w-12 mx-auto text-gray-400 dark:text-gray-500 mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No answers yet</p>
          </div>
        )}
      </div>

      {/* Edit Answer Dialog */}
      <Dialog open={!!editingAnswer} onOpenChange={(open) => !open && setEditingAnswer(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Answer</DialogTitle>
            <DialogDescription>
              Make changes to your answer below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {editingAnswer?.question && (
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-sm text-gray-500 dark:text-gray-400">Answering:</p>
                <p className="font-medium text-gray-900 dark:text-white">{editingAnswer.question.title}</p>
              </div>
            )}

            <div className="space-y-2">
              <Label>Answer Content</Label>
              <div data-testid="edit-answer-content-editor">
                <RichTextEditor
                  content={editAnswerContent}
                  onChange={setEditAnswerContent}
                  placeholder="Answer content (min 30 characters)"
                  minHeight="200px"
                />
              </div>
              <p className="text-xs text-gray-500">
                {editAnswerContent.replace(/<[^>]*>/g, '').length} characters
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingAnswer(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAnswer} disabled={isSavingAnswer} data-testid="save-answer-btn">
              {isSavingAnswer ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Answer Dialog */}
      <AlertDialog open={!!deletingAnswer} onOpenChange={(open) => !open && setDeletingAnswer(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Answer</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this answer? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAnswer}
              disabled={isDeletingAnswer}
              className="bg-red-500 hover:bg-red-600"
              data-testid="confirm-delete-answer-btn"
            >
              {isDeletingAnswer ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
