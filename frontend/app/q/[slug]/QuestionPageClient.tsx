"use client";

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { RichTextEditor } from '@/components/editor/RichTextEditor';
import { ShareButton } from '@/components/ShareButton';
import { ReportButton } from '@/components/ReportButton';
import { formatDate } from '@/lib/utils';
import { 
  CheckCircle, 
  ThumbsUp, 
  ThumbsDown,
  MessageSquare, 
  Send, 
  Loader2, 
  Trophy,
  Check
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Answer {
  answer_id: string;
  content: string;
  like_count: number;
  upvote_count?: number;
  downvote_count?: number;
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

type SortOption = 'top' | 'newest' | 'oldest';
type VoteType = 'up' | 'down' | null;

interface VoteState {
  user_vote: VoteType;
  upvotes: number;
  downvotes: number;
  score: number;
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
  const [isAccepting, setIsAccepting] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('top');
  const [answerComments, setAnswerComments] = useState<Record<string, Comment[]>>({});
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [answerVotes, setAnswerVotes] = useState<Record<string, VoteState>>({});
  const [votingInProgress, setVotingInProgress] = useState<Record<string, boolean>>({});

  const isQuestionOwner = user?.user_id === questionUserId;

  // Sort answers: Accepted first, then by selected criteria
  const sortedAnswers = useMemo(() => {
    const sorted = [...answers].sort((a, b) => {
      // Accepted answer always first
      if (a.is_accepted && !b.is_accepted) return -1;
      if (!a.is_accepted && b.is_accepted) return 1;

      // Then sort by selected option
      switch (sortBy) {
        case 'top':
          // Sort by likes, then by recency as tiebreaker
          if (b.like_count !== a.like_count) {
            return b.like_count - a.like_count;
          }
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'oldest':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        default:
          return 0;
      }
    });
    return sorted;
  }, [answers, sortBy]);

  // Determine top voted answer (exclude accepted)
  const topVotedAnswerId = useMemo(() => {
    const nonAccepted = answers.filter(a => !a.is_accepted);
    if (nonAccepted.length === 0) return null;
    
    const sorted = nonAccepted.sort((a, b) => {
      if (b.like_count !== a.like_count) return b.like_count - a.like_count;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    
    // Only show "Top Voted" badge if there's more than 1 non-accepted answer and it has likes
    if (sorted.length > 1 && sorted[0].like_count > 0) {
      return sorted[0].answer_id;
    }
    return null;
  }, [answers]);

  // Fetch initial vote status for answers
  useEffect(() => {
    if (answers.length > 0) {
      answers.forEach(answer => {
        checkVoteStatus(answer.answer_id, answer);
      });
    }
  }, [user, answers.length]);

  const checkVoteStatus = async (answerId: string, answer: Answer) => {
    try {
      const res = await fetch(`/api/votes?type=answer&target_id=${answerId}`, {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setAnswerVotes(prev => ({ 
          ...prev, 
          [answerId]: {
            user_vote: data.user_vote,
            upvotes: data.upvotes ?? answer.upvote_count ?? answer.like_count ?? 0,
            downvotes: data.downvotes ?? answer.downvote_count ?? 0,
            score: data.score ?? (data.upvotes - data.downvotes)
          }
        }));
      }
    } catch (error) {
      console.error('Failed to check vote status:', error);
      // Fallback to answer data
      setAnswerVotes(prev => ({ 
        ...prev, 
        [answerId]: {
          user_vote: null,
          upvotes: answer.upvote_count ?? answer.like_count ?? 0,
          downvotes: answer.downvote_count ?? 0,
          score: (answer.upvote_count ?? answer.like_count ?? 0) - (answer.downvote_count ?? 0)
        }
      }));
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please login to answer');
      return;
    }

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

    setIsAccepting(answerId);
    try {
      const res = await fetch(`/api/answers/${answerId}/accept`, {
        method: 'POST',
        credentials: 'include'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to accept answer');
      }

      const data = await res.json();
      
      // Update local state - only one answer can be accepted
      setAnswers(answers.map(a => ({
        ...a,
        is_accepted: a.answer_id === answerId ? data.is_accepted : false
      })));
      
      toast.success(data.message || (data.is_accepted ? 'Answer accepted!' : 'Answer unaccepted'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update answer');
    } finally {
      setIsAccepting(null);
    }
  };

  const handleVoteAnswer = async (answerId: string, voteType: 'up' | 'down') => {
    if (!user) {
      toast.error('Please login to vote');
      return;
    }

    if (votingInProgress[answerId]) return;

    setVotingInProgress(prev => ({ ...prev, [answerId]: true }));

    try {
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          target_type: 'answer', 
          target_id: answerId,
          vote_type: voteType
        }),
        credentials: 'include'
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to vote');
      }

      const data = await res.json();
      setAnswerVotes(prev => ({ 
        ...prev, 
        [answerId]: {
          user_vote: data.user_vote,
          upvotes: data.upvotes,
          downvotes: data.downvotes,
          score: data.score
        }
      }));
      
      // Update answers for sorting purposes
      setAnswers(answers.map(a => 
        a.answer_id === answerId 
          ? { 
              ...a, 
              like_count: data.upvotes,
              upvote_count: data.upvotes,
              downvote_count: data.downvotes
            } 
          : a
      ));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to vote');
    } finally {
      setVotingInProgress(prev => ({ ...prev, [answerId]: false }));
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

  // Get card styling based on answer status
  const getAnswerCardStyle = (answer: Answer) => {
    if (answer.is_accepted) {
      return 'border-green-300 dark:border-green-700 bg-green-50/50 dark:bg-green-950/30';
    }
    if (answer.answer_id === topVotedAnswerId) {
      return 'border-amber-300 dark:border-amber-700 bg-amber-50/30 dark:bg-amber-950/20';
    }
    return 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900';
  };

  return (
    <section data-testid="answers-section">
      {/* Answers Header with Sort Options */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h2 className="text-xl font-bold dark:text-white" data-testid="answers-count">
          {answers.length} {answers.length === 1 ? 'Answer' : 'Answers'}
        </h2>
        
        {answers.length > 1 && (
          <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 rounded-full p-1">
            <button
              onClick={() => setSortBy('top')}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                sortBy === 'top'
                  ? 'bg-white dark:bg-gray-700 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
              data-testid="sort-top"
            >
              Top
            </button>
            <button
              onClick={() => setSortBy('newest')}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                sortBy === 'newest'
                  ? 'bg-white dark:bg-gray-700 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
              data-testid="sort-newest"
            >
              Newest
            </button>
            <button
              onClick={() => setSortBy('oldest')}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                sortBy === 'oldest'
                  ? 'bg-white dark:bg-gray-700 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
              data-testid="sort-oldest"
            >
              Oldest
            </button>
          </div>
        )}
      </div>

      {/* Answers List */}
      <div className="space-y-4" data-testid="answers-list">
        {sortedAnswers.length > 0 ? (
          sortedAnswers.map((answer) => (
            <article 
              key={answer.answer_id}
              className={`rounded-xl border p-4 sm:p-6 transition-all ${getAnswerCardStyle(answer)}`}
              data-testid={`answer-${answer.answer_id}`}
              data-accepted={answer.is_accepted}
            >
              <div className="flex gap-3 sm:gap-4">
                {/* Vote/Accept Column */}
                <div className="flex flex-col items-center gap-1 sm:gap-2 w-12 sm:w-14 flex-shrink-0">
                  {/* Upvote Button */}
                  <button
                    onClick={() => handleVoteAnswer(answer.answer_id, 'up')}
                    disabled={votingInProgress[answer.answer_id]}
                    className={`p-2 rounded-full transition-all active:scale-95 ${
                      answerVotes[answer.answer_id]?.user_vote === 'up'
                        ? 'bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400' 
                        : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 dark:text-gray-500 hover:text-green-600 dark:hover:text-green-400'
                    }`}
                    title={answerVotes[answer.answer_id]?.user_vote === 'up' ? 'Remove upvote' : 'Upvote this answer'}
                    data-testid={`upvote-answer-${answer.answer_id}`}
                  >
                    <ThumbsUp className={`h-5 w-5 ${answerVotes[answer.answer_id]?.user_vote === 'up' ? 'fill-current' : ''}`} />
                  </button>
                  
                  {/* Vote Score */}
                  <span className={`font-semibold text-base ${
                    (answerVotes[answer.answer_id]?.score ?? answer.like_count ?? 0) > 0 
                      ? 'text-green-600 dark:text-green-400' 
                      : (answerVotes[answer.answer_id]?.score ?? answer.like_count ?? 0) < 0
                        ? 'text-red-500 dark:text-red-400'
                        : 'text-gray-400 dark:text-gray-500'
                  }`} data-testid={`vote-score-${answer.answer_id}`}>
                    {answerVotes[answer.answer_id]?.score ?? answer.like_count ?? 0}
                  </span>

                  {/* Downvote Button */}
                  <button
                    onClick={() => handleVoteAnswer(answer.answer_id, 'down')}
                    disabled={votingInProgress[answer.answer_id]}
                    className={`p-2 rounded-full transition-all active:scale-95 ${
                      answerVotes[answer.answer_id]?.user_vote === 'down'
                        ? 'bg-red-100 dark:bg-red-900/50 text-red-500 dark:text-red-400' 
                        : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400'
                    }`}
                    title={answerVotes[answer.answer_id]?.user_vote === 'down' ? 'Remove downvote' : 'Downvote this answer'}
                    data-testid={`downvote-answer-${answer.answer_id}`}
                  >
                    <ThumbsDown className={`h-5 w-5 ${answerVotes[answer.answer_id]?.user_vote === 'down' ? 'fill-current' : ''}`} />
                  </button>

                  {/* Accept Button/Status */}
                  {isQuestionOwner ? (
                    <button
                      onClick={() => handleAcceptAnswer(answer.answer_id)}
                      disabled={isAccepting === answer.answer_id}
                      className={`p-2 rounded-full transition-all active:scale-95 ${
                        answer.is_accepted
                          ? 'bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400'
                          : 'hover:bg-green-100 dark:hover:bg-green-900/30 text-gray-400 dark:text-gray-500 hover:text-green-600 dark:hover:text-green-400'
                      }`}
                      title={answer.is_accepted ? 'Click to unaccept' : 'Accept this answer'}
                      data-testid={`accept-answer-${answer.answer_id}`}
                    >
                      {isAccepting === answer.answer_id ? (
                        <Loader2 className="h-6 w-6 animate-spin" />
                      ) : (
                        <CheckCircle className={`h-6 w-6 ${answer.is_accepted ? 'fill-green-100 dark:fill-green-900' : ''}`} />
                      )}
                    </button>
                  ) : answer.is_accepted ? (
                    <div className="p-2 text-green-600 dark:text-green-400" title="Accepted answer">
                      <CheckCircle className="h-6 w-6 fill-green-100 dark:fill-green-900" />
                    </div>
                  ) : null}
                </div>

                {/* Answer Content */}
                <div className="flex-1 min-w-0">
                  {/* Status Badges */}
                  {(answer.is_accepted || answer.answer_id === topVotedAnswerId) && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {answer.is_accepted && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm font-medium shadow-sm">
                          <Check className="w-4 h-4" />
                          <span>Accepted Answer</span>
                        </div>
                      )}
                      {answer.answer_id === topVotedAnswerId && !answer.is_accepted && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 text-white rounded-lg text-sm font-medium shadow-sm">
                          <Trophy className="w-4 h-4" />
                          <span>Top Voted</span>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Content */}
                  <div 
                    className="question-content mb-4"
                    dangerouslySetInnerHTML={{ __html: answer.content }}
                  />

                  {/* Answer Footer */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                    {/* Author Info */}
                    {answer.user && (
                      <Link 
                        href={`/u/${answer.user.username}`}
                        className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={answer.user.avatar_url} />
                          <AvatarFallback className="text-xs bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                            {answer.user.username?.[0]?.toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="text-sm">
                          <span className="font-medium text-gray-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400">
                            {answer.user.username}
                          </span>
                          <span className="text-purple-600 dark:text-purple-400 ml-1 font-medium">
                            {answer.user.reputation} rep
                          </span>
                        </div>
                      </Link>
                    )}
                    
                    {/* Actions */}
                    <div className="flex items-center gap-3 text-sm">
                      <button
                        onClick={() => toggleComments(answer.answer_id)}
                        className="text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 flex items-center gap-1 transition-colors"
                      >
                        <MessageSquare className="h-4 w-4" />
                        <span className="hidden sm:inline">Comments</span>
                      </button>
                      <ShareButton 
                        title="Check out this answer"
                        description=""
                      />
                      <ReportButton targetType="answer" targetId={answer.answer_id} />
                      <span className="text-gray-400 dark:text-gray-500 hidden sm:inline">
                        {formatDate(answer.created_at)}
                      </span>
                    </div>
                  </div>

                  {/* Comments Section */}
                  {showComments[answer.answer_id] && (
                    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 space-y-3">
                      {answerComments[answer.answer_id]?.map(comment => (
                        <div key={comment.comment_id} className="flex gap-2 text-sm">
                          <Link href={`/u/${comment.user?.username}`} className="flex-shrink-0">
                            <Avatar className="h-6 w-6">
                              <AvatarImage src={comment.user?.avatar_url} />
                              <AvatarFallback className="text-xs">{comment.user?.username?.[0]?.toUpperCase()}</AvatarFallback>
                            </Avatar>
                          </Link>
                          <div className="flex-1">
                            <span className="font-medium text-purple-600 dark:text-purple-400">{comment.user?.username}</span>
                            {' '}
                            <span className="text-gray-700 dark:text-gray-300">{comment.content}</span>
                            <span className="text-gray-400 dark:text-gray-500 text-xs ml-2">{formatDate(comment.created_at)}</span>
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
                            className="flex-1 text-sm px-3 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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
          ))
        ) : (
          <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
            <MessageSquare className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
            <p className="text-gray-600 dark:text-gray-400">No answers yet. Be the first to answer!</p>
          </div>
        )}
      </div>

      {/* Answer Form */}
      <div className="mt-8 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4 sm:p-6" data-testid="answer-form-section">
        <h3 className="text-lg font-semibold mb-4 dark:text-white">Your Answer</h3>
        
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
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">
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
                    Posting...
                  </>
                ) : 'Post Your Answer'}
              </Button>
            </div>
          </form>
        ) : (
          <div className="text-center py-8 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
            <MessageSquare className="h-12 w-12 mx-auto text-gray-400 dark:text-gray-500 mb-4" />
            <p className="text-gray-600 dark:text-gray-400 mb-4">Sign in to answer this question</p>
            <Link href="/login">
              <Button>Sign In to Answer</Button>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
