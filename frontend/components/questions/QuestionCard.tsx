import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MessageSquare, ThumbsUp, Eye, CheckCircle } from 'lucide-react';
import { formatDate, stripHtml, truncateText } from '@/lib/utils';

interface QuestionCardProps {
  question: {
    question_id: string;
    title: string;
    slug: string;
    content: string;
    topic?: {
      name: string;
      slug: string;
    };
    tags?: string[];
    user?: {
      username: string;
      avatar_url?: string;
      reputation: number;
    };
    view_count: number;
    like_count: number;
    answer_count: number;
    has_accepted_answer?: boolean;
    created_at: string;
  };
}

export function QuestionCard({ question }: QuestionCardProps) {
  const plainContent = stripHtml(question.content);
  const excerpt = truncateText(plainContent, 150);

  return (
    <article 
      className="bg-white rounded-xl border p-4 sm:p-6 hover:shadow-md transition-shadow"
      data-testid={`question-card-${question.question_id}`}
    >
      <div className="flex gap-4">
        {/* Stats - Desktop */}
        <div className="hidden sm:flex flex-col items-center gap-2 text-center min-w-[60px]">
          <div className={`px-3 py-1 rounded-lg ${question.answer_count > 0 ? (question.has_accepted_answer ? 'bg-green-100 text-green-700' : 'bg-purple-100 text-purple-700') : 'bg-gray-100 text-gray-600'}`}>
            <span className="font-semibold">{question.answer_count}</span>
            <p className="text-xs">answers</p>
          </div>
          <div className="text-gray-500 text-sm flex items-center gap-1">
            <ThumbsUp className="h-3 w-3" />
            <span>{question.like_count}</span>
          </div>
          <div className="text-gray-500 text-sm flex items-center gap-1">
            <Eye className="h-3 w-3" />
            <span>{question.view_count}</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2 mb-2">
            {question.has_accepted_answer && (
              <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
            )}
            <Link 
              href={`/questions/${question.slug}`}
              className="text-lg font-semibold hover:text-purple-600 transition-colors line-clamp-2"
              data-testid={`question-title-${question.question_id}`}
            >
              {question.title}
            </Link>
          </div>

          <p className="text-gray-600 text-sm mb-3 line-clamp-2">{excerpt}</p>

          {/* Tags & Topic */}
          <div className="flex flex-wrap gap-2 mb-3">
            {question.topic && (
              <Link href={`/topics/${question.topic.slug}`}>
                <Badge variant="purple" className="cursor-pointer hover:opacity-80">
                  {question.topic.name}
                </Badge>
              </Link>
            )}
            {question.tags?.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>

          {/* Meta - Mobile Stats + Author */}
          <div className="flex items-center justify-between">
            {/* Mobile Stats */}
            <div className="flex sm:hidden gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <MessageSquare className="h-3 w-3" />
                {question.answer_count}
              </span>
              <span className="flex items-center gap-1">
                <ThumbsUp className="h-3 w-3" />
                {question.like_count}
              </span>
              <span className="flex items-center gap-1">
                <Eye className="h-3 w-3" />
                {question.view_count}
              </span>
            </div>

            {/* Author */}
            {question.user && (
              <Link 
                href={`/profile/${question.user.username}`}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-purple-600 transition-colors"
              >
                <Avatar className="h-6 w-6">
                  <AvatarImage src={question.user.avatar_url} />
                  <AvatarFallback className="text-xs">{question.user.username?.[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <span>{question.user.username}</span>
                <span className="text-purple-600 font-medium">{question.user.reputation}</span>
                <span className="text-gray-400">•</span>
                <span>{formatDate(question.created_at)}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
