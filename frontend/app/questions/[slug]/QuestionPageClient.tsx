"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { RichTextEditor } from '@/components/editor/RichTextEditor';
import { ShareButton } from '@/components/ShareButton';
import { ReportButton } from '@/components/ReportButton';
import { formatDate } from '@/lib/utils';
import { CheckCircle, ThumbsUp, MessageSquare, Send, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface Answer {
  answer_id: string;
  content: string;
  like_count: number;
  is_accepted: boolean;
  created_at: string;
  user?: {
    user_id: string;
    username: string;
    avatar_url?: string;
    reputation: number;
  } | null;
}

interface Comment {
  comment_id: string;
  content: string;
  created_at: string;
  user?: {
    username: string;
    avatar_url?: string;
    reputation: number;
  } | null;
}

interface Props {
  questionId: string;
  questionUserId?: string;
  initialAnswers: Answer[];
}

export function QuestionPageClient({ 
  questionId, 
  questionUserId, 
  initialAnswers
}: Props) {
  const { user } = useAuth();
  const [answers, setAnswers] = useState(initialAnswers);
  const [newAnswer, setNewAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [answerComments, setAnswerComments] = useState<Record<string, Comment[]>>({});
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [answerLikes, setAnswerLikes] = useState<Record<string, boolean>>({});

  const isQuestionOwner = user?.user_id === questionUserId;

  // Fetch initial like status for answers
  useEffect(() => {
    if (user && answers.length > 0) {
      answers.forEach(answer => {
        checkLikeStatus(answer.answer_id);
      });
    }
  }, [user, answers.length]);

  const checkLikeStatus = async (answerId: string) => {
    try {
      const res = await fetch(`/api/likes?type=answer&target_id=${answerId}`, {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setAnswerLikes(prev => ({ ...prev, [answerId]: data.liked }));
      }
    } catch (error) {
      console.error('Failed to check like status:', error);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please login to answer');
      return;
    }

    // Strip HTML tags for character count validation
    const plainText = newAnswer.replace(/<[^>]*>/g, '');
    if (plainText.length < 30) {
      toast.error('Answer must be at least 30 characters');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_id: questionId,
          content: newAnswer
        }),
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to submit answer');
      }

      const data = await res.json();
      setAnswers([...answers, {
        ...data.answer,
        user: {
          user_id: user.user_id,
          username: user.username,
          avatar_url: user.avatar_url,
          reputation: user.reputation
        }
      }]);
      setNewAnswer('');
      toast.success('Answer submitted successfully!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to submit answer');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAcceptAnswer = async (answerId: string) => {
    if (!isQuestionOwner) return;

    try {
      const res = await fetch(`/api/answers/${answerId}/accept`, {
        method: 'POST',
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to accept answer');
      }

      setAnswers(answers.map(a => ({
        ...a,
        is_accepted: a.answer_id === answerId
      })));
      toast.success('Answer accepted!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to accept answer');
    }
  };

  const handleLikeAnswer = async (answerId: string) => {
    if (!user) {
      toast.error('Please login to like');
      return;
    }

    try {
      const res = await fetch('/api/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target_type: 'answer', target_id: answerId }),
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Failed to like');

      const data = await res.json();
      setAnswerLikes(prev => ({ ...prev, [answerId]: data.liked }));
      setAnswers(answers.map(a => 
        a.answer_id === answerId ? { ...a, like_count: data.like_count } : a
      ));
    } catch (error) {
      toast.error('Failed to like');
    }
  };

  const loadComments = async (answerId: string) => {
    try {
      const res = await fetch(`/api/comments?type=answer&target_id=${answerId}`);
      if (res.ok) {
        const data = await res.json();
        setAnswerComments(prev => ({ ...prev, [answerId]: data.comments || [] }));
      }
    } catch (error) {
      console.error('Failed to load comments:', error);
    }
  };

  const toggleComments = (answerId: string) => {
    if (!showComments[answerId] && !answerComments[answerId]) {
      loadComments(answerId);
    }
    setShowComments(prev => ({ ...prev, [answerId]: !prev[answerId] }));
  };

  const submitComment = async (answerId: string) => {
    if (!user) {
      toast.error('Please login to comment');
      return;
    }

    const content = newComment[answerId]?.trim();
    if (!content || content.length < 5) {
      toast.error('Comment must be at least 5 characters');
      return;
    }

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_type: 'answer',
          target_id: answerId,
          content
        }),
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Failed to add comment');

      const data = await res.json();
      setAnswerComments(prev => ({
        ...prev,
        [answerId]: [...(prev[answerId] || []), data.comment]
      }));
      setNewComment(prev => ({ ...prev, [answerId]: '' }));
      toast.success('Comment added');
    } catch (error) {
      toast.error('Failed to add comment');
    }
  };

  return (
    <section>
      {/* Answers Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold" data-testid="answers-count">
          {answers.length} {answers.length === 1 ? 'Answer' : 'Answers'}
        </h2>
      </div>

      {/* Answers List */}
      <div className="space-y-4" data-testid="answers-list">
        {answers.map((answer) => (
          <article 
            key={answer.answer_id}
            className={`bg-white rounded-xl border p-6 ${answer.is_accepted ? 'border-green-300 bg-green-50/30' : ''}`}
            data-testid={`answer-${answer.answer_id}`}
          >
            <div className="flex gap-4">
              {/* Vote/Accept Column */}
              <div className="flex flex-col items-center gap-2">
                {/* Like Button */}
                <button
                  onClick={() => handleLikeAnswer(answer.answer_id)}
                  className={`p-2 rounded-full transition-colors ${
                    answerLikes[answer.answer_id] 
                      ? 'bg-purple-100 text-purple-600' 
                      : 'hover:bg-gray-100 text-gray-400'
                  }`}
                  title="Like this answer"
                >
                  <ThumbsUp className={`h-5 w-5 ${answerLikes[answer.answer_id] ? 'fill-current' : ''}`} />
                </button>
                <span className="font-medium">{answer.like_count}</span>

                {/* Accept Button (for question owner) */}
                {isQuestionOwner && !answer.is_accepted && (
                  <button
                    onClick={() => handleAcceptAnswer(answer.answer_id)}
                    className="p-2 rounded-full hover:bg-green-100 text-gray-400 hover:text-green-600 transition-colors"
                    title="Accept this answer"
                    data-testid={`accept-answer-${answer.answer_id}`}
                  >
                    <CheckCircle className="h-6 w-6" />
                  </button>
                )}
                {answer.is_accepted && (
                  <div className="p-2 text-green-600" title="Accepted answer">
                    <CheckCircle className="h-6 w-6 fill-green-100" />
                  </div>
                )}
              </div>

              {/* Answer Content */}
              <div className="flex-1 min-w-0">
                {answer.is_accepted && (
                  <Badge variant="green" className="mb-3">Accepted Answer</Badge>
                )}
                
                <div 
                  className="question-content mb-4"
                  dangerouslySetInnerHTML={{ __html: answer.content }}
                />

                {/* Answer Footer */}
                <div className="flex items-center justify-between pt-4 border-t">
                  {answer.user && (
                    <Link 
                      href={`/profile/${answer.user.username}`}
                      className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={answer.user.avatar_url} />
                        <AvatarFallback className="text-xs">{answer.user.username?.[0]?.toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="text-sm">
                        <span className="font-medium">{answer.user.username}</span>
                        <span className="text-purple-600 ml-1">{answer.user.reputation}</span>
                      </div>
                    </Link>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleComments(answer.answer_id)}
                      className="text-sm text-gray-500 hover:text-purple-600 flex items-center gap-1"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Comments
                    </button>
                    <ReportButton targetType="answer" targetId={answer.answer_id} />
                    <span className="text-sm text-gray-500">
                      answered {formatDate(answer.created_at)}
                    </span>
                  </div>
                </div>

                {/* Comments Section */}
                {showComments[answer.answer_id] && (
                  <div className="mt-4 pt-4 border-t space-y-3">
                    {answerComments[answer.answer_id]?.map(comment => (
                      <div key={comment.comment_id} className="flex gap-2 text-sm">
                        <Link href={`/profile/${comment.user?.username}`} className="flex-shrink-0">
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={comment.user?.avatar_url} />
                            <AvatarFallback className="text-xs">{comment.user?.username?.[0]?.toUpperCase()}</AvatarFallback>
                          </Avatar>
                        </Link>
                        <div className="flex-1">
                          <span className="font-medium text-purple-600">{comment.user?.username}</span>
                          {' '}
                          <span className="text-gray-700">{comment.content}</span>
                          <span className="text-gray-400 text-xs ml-2">{formatDate(comment.created_at)}</span>
                        </div>
                      </div>
                    ))}
                    
                    {user && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newComment[answer.answer_id] || ''}
                          onChange={(e) => setNewComment(prev => ({ ...prev, [answer.answer_id]: e.target.value }))}
                          placeholder="Add a comment..."
                          className="flex-1 text-sm px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                          onKeyDown={(e) => e.key === 'Enter' && submitComment(answer.answer_id)}
                        />
                        <Button
                          size="sm"
                          onClick={() => submitComment(answer.answer_id)}
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Answer Form */}
      <div className="mt-8 bg-white rounded-xl border p-6" data-testid="answer-form-section">
        <h3 className="text-lg font-semibold mb-4">Your Answer</h3>
        
        {user ? (
          <form onSubmit={handleSubmitAnswer}>
            <div data-testid="answer-textarea">
              <RichTextEditor
                content={newAnswer}
                onChange={setNewAnswer}
                placeholder="Write your answer here... (minimum 30 characters)"
                minHeight="200px"
                imageFolder="answers"
              />
            </div>
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-gray-500">
                {newAnswer.replace(/<[^>]*>/g, '').length} characters (minimum 30)
              </p>
              <Button 
                type="submit" 
                disabled={isSubmitting || newAnswer.replace(/<[^>]*>/g, '').length < 30}
                data-testid="submit-answer-btn"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : 'Post Your Answer'}
              </Button>
            </div>
          </form>
        ) : (
          <div className="text-center py-8 bg-gray-50 rounded-lg">
            <MessageSquare className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 mb-4">Sign in to answer this question</p>
            <Link href="/login">
              <Button>Sign In to Answer</Button>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
