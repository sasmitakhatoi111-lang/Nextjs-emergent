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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Pencil, 
  Trash2, 
  MessageSquare,
  ThumbsUp,
  Loader2
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Question {
  question_id: string;
  title: string;
  slug: string;
  content: string;
  topic?: { name: string; slug: string };
  tags?: string[];
  view_count: number;
  like_count: number;
  answer_count: number;
  created_at: string;
  user?: {
    username: string;
    avatar_url?: string;
    reputation: number;
  };
}

interface ProfileContentProps {
  profileUserId: string;
  questions: Question[];
}

export function ProfileContent({ profileUserId, questions: initialQuestions }: ProfileContentProps) {
  const { user } = useAuth();
  const router = useRouter();
  const isOwner = user?.user_id === profileUserId;

  const [questions, setQuestions] = useState(initialQuestions);

  // Edit Question State
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [editQuestionTitle, setEditQuestionTitle] = useState('');
  const [editQuestionContent, setEditQuestionContent] = useState('');
  const [isSavingQuestion, setIsSavingQuestion] = useState(false);

  // Delete Question State
  const [deletingQuestion, setDeletingQuestion] = useState<Question | null>(null);
  const [isDeletingQuestion, setIsDeletingQuestion] = useState(false);

  // Edit Question Handlers
  const openEditQuestion = (question: Question) => {
    setEditingQuestion(question);
    setEditQuestionTitle(question.title);
    setEditQuestionContent(question.content);
  };

  const handleSaveQuestion = async () => {
    if (!editingQuestion) return;

    if (editQuestionTitle.length < 10) {
      toast.error('Title must be at least 10 characters');
      return;
    }

    const plainContent = editQuestionContent.replace(/<[^>]*>/g, '');
    if (plainContent.length < 30) {
      toast.error('Content must be at least 30 characters');
      return;
    }

    setIsSavingQuestion(true);
    try {
      const res = await fetch(`/api/questions/${editingQuestion.slug}/edit`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editQuestionTitle,
          content: editQuestionContent
        }),
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update question');
      }

      // Update local state
      setQuestions(questions.map(q => 
        q.question_id === editingQuestion.question_id 
          ? { ...q, title: editQuestionTitle, content: editQuestionContent }
          : q
      ));

      toast.success('Question updated successfully');
      setEditingQuestion(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update question');
    } finally {
      setIsSavingQuestion(false);
    }
  };

  // Delete Question Handlers
  const handleDeleteQuestion = async () => {
    if (!deletingQuestion) return;

    setIsDeletingQuestion(true);
    try {
      const res = await fetch(`/api/questions/${deletingQuestion.slug}/edit`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete question');
      }

      // Remove from local state
      setQuestions(questions.filter(q => q.question_id !== deletingQuestion.question_id));

      toast.success('Question deleted successfully');
      setDeletingQuestion(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete question');
    } finally {
      setIsDeletingQuestion(false);
    }
  };

  return (
    <>
      <div className="space-y-4">
        {questions.length > 0 ? (
          questions.map((question) => (
            <div 
              key={question.question_id} 
              className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4"
              data-testid={`profile-question-${question.question_id}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <Link 
                    href={`/q/${question.slug}`}
                    className="font-semibold text-gray-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400 line-clamp-2"
                  >
                    {question.title}
                  </Link>
                  
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-500 dark:text-gray-400">
                    <span className="flex items-center gap-1">
                      <ThumbsUp className="h-3.5 w-3.5" />
                      {question.like_count}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {question.answer_count}
                    </span>
                    <span>{formatDate(question.created_at)}</span>
                    {question.topic && (
                      <Badge variant="secondary" className="text-xs">
                        {question.topic.name}
                      </Badge>
                    )}
                  </div>
                </div>

                {isOwner && (
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditQuestion(question)}
                      data-testid={`edit-question-${question.question_id}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingQuestion(question)}
                      className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                      data-testid={`delete-question-${question.question_id}`}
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
            <MessageSquare className="h-12 w-12 mx-auto text-gray-400 dark:text-gray-500 mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No questions yet</p>
          </div>
        )}
      </div>

      {/* Edit Question Dialog */}
      <Dialog open={!!editingQuestion} onOpenChange={(open) => !open && setEditingQuestion(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Question</DialogTitle>
            <DialogDescription>
              Make changes to your question below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="question-title">Title</Label>
              <Input
                id="question-title"
                value={editQuestionTitle}
                onChange={(e) => setEditQuestionTitle(e.target.value)}
                placeholder="Question title (min 10 characters)"
                data-testid="edit-question-title-input"
              />
              <p className="text-xs text-gray-500">{editQuestionTitle.length} characters</p>
            </div>

            <div className="space-y-2">
              <Label>Content</Label>
              <div data-testid="edit-question-content-editor">
                <RichTextEditor
                  content={editQuestionContent}
                  onChange={setEditQuestionContent}
                  placeholder="Question content (min 30 characters)"
                  minHeight="200px"
                />
              </div>
              <p className="text-xs text-gray-500">
                {editQuestionContent.replace(/<[^>]*>/g, '').length} characters
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingQuestion(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveQuestion} disabled={isSavingQuestion} data-testid="save-question-btn">
              {isSavingQuestion ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Question Dialog */}
      <AlertDialog open={!!deletingQuestion} onOpenChange={(open) => !open && setDeletingQuestion(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Question</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this question? This action cannot be undone.
              All answers to this question will also be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteQuestion}
              disabled={isDeletingQuestion}
              className="bg-red-500 hover:bg-red-600"
              data-testid="confirm-delete-question-btn"
            >
              {isDeletingQuestion ? (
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
