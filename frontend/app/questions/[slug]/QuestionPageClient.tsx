"use client";

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import { CheckCircle, ThumbsUp, MessageSquare } from 'lucide-react';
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

  const isQuestionOwner = user?.user_id === questionUserId;

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please login to answer');
      return;
    }

    if (newAnswer.trim().length < 30) {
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
              {/* Accept Button (for question owner) */}
              <div className="flex flex-col items-center">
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
                <div className="flex items-center gap-1 mt-2 text-gray-500">
                  <ThumbsUp className="h-4 w-4" />
                  <span>{answer.like_count}</span>
                </div>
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
                {answer.user && (
                  <div className="flex items-center justify-between pt-4 border-t">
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
                    <span className="text-sm text-gray-500">
                      answered {formatDate(answer.created_at)}
                    </span>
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
            <textarea
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              placeholder="Write your answer here... (minimum 30 characters)"
              className="w-full p-4 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[200px]"
              data-testid="answer-textarea"
            />
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-gray-500">
                {newAnswer.length} characters (minimum 30)
              </p>
              <Button 
                type="submit" 
                disabled={isSubmitting || newAnswer.trim().length < 30}
                data-testid="submit-answer-btn"
              >
                {isSubmitting ? 'Submitting...' : 'Post Your Answer'}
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
