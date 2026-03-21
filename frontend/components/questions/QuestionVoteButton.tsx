"use client";

import { useState, useCallback } from 'react';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import toast from 'react-hot-toast';

type VoteType = 'up' | 'down' | null;

interface QuestionVoteButtonProps {
  questionId: string;
  initialUpvotes: number;
  initialDownvotes?: number;
}

export function QuestionVoteButton({ 
  questionId, 
  initialUpvotes, 
  initialDownvotes = 0 
}: QuestionVoteButtonProps) {
  const { user } = useAuth();
  const [userVote, setUserVote] = useState<VoteType>(null);
  const [upvotes, setUpvotes] = useState(initialUpvotes);
  const [downvotes, setDownvotes] = useState(initialDownvotes);
  const [isVoting, setIsVoting] = useState(false);

  const score = upvotes - downvotes;

  const handleVote = useCallback(async (voteType: 'up' | 'down') => {
    if (!user) {
      toast.error('Please login to vote');
      return;
    }

    if (isVoting) return;

    setIsVoting(true);

    try {
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_type: 'question',
          target_id: questionId,
          vote_type: voteType
        }),
        credentials: 'include'
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to vote');
      }

      const data = await res.json();
      setUserVote(data.user_vote);
      setUpvotes(data.upvotes);
      setDownvotes(data.downvotes);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to vote');
    } finally {
      setIsVoting(false);
    }
  }, [user, isVoting, questionId]);

  return (
    <div className="flex items-center gap-2">
      {/* Upvote Button */}
      <button
        onClick={() => handleVote('up')}
        disabled={isVoting}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
          userVote === 'up'
            ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-green-600 dark:hover:text-green-400'
        }`}
        data-testid={`upvote-question-${questionId}`}
        title={userVote === 'up' ? 'Remove upvote' : 'Upvote this question'}
      >
        <ThumbsUp className={`h-4 w-4 ${userVote === 'up' ? 'fill-current' : ''}`} />
        <span className="font-medium text-sm">{upvotes}</span>
      </button>

      {/* Score Display */}
      <span 
        className={`font-semibold text-sm min-w-[32px] text-center ${
          score > 0 
            ? 'text-green-600 dark:text-green-400' 
            : score < 0 
              ? 'text-red-500 dark:text-red-400' 
              : 'text-gray-500 dark:text-gray-400'
        }`}
        data-testid={`vote-score-question-${questionId}`}
        title={`Score: ${score} (${upvotes} up, ${downvotes} down)`}
      >
        {score >= 0 ? '+' : ''}{score}
      </span>

      {/* Downvote Button */}
      <button
        onClick={() => handleVote('down')}
        disabled={isVoting}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
          userVote === 'down'
            ? 'bg-red-100 dark:bg-red-900/30 text-red-500 dark:text-red-400'
            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-red-500 dark:hover:text-red-400'
        }`}
        data-testid={`downvote-question-${questionId}`}
        title={userVote === 'down' ? 'Remove downvote' : 'Downvote this question'}
      >
        <ThumbsDown className={`h-4 w-4 ${userVote === 'down' ? 'fill-current' : ''}`} />
        <span className="font-medium text-sm">{downvotes}</span>
      </button>
    </div>
  );
}
