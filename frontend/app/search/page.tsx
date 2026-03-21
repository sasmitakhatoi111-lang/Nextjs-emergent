"use client";

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Search, 
  Filter, 
  Loader2, 
  MessageSquare, 
  ThumbsUp, 
  CheckCircle,
  User,
  X,
  Calendar
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface Question {
  question_id: string;
  title: string;
  slug: string;
  content: string;
  upvotes: number;
  answer_count: number;
  has_accepted_answer?: boolean;
  created_at: string;
  author?: {
    user_id: string;
    username: string;
    avatar_url?: string;
  };
}

interface UserResult {
  user_id: string;
  username: string;
  full_name?: string;
  avatar_url?: string;
  bio?: string;
  reputation: number;
  is_verified?: boolean;
}

interface Topic {
  topic_id: string;
  name: string;
  slug: string;
}

function AdvancedSearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [type, setType] = useState(searchParams.get('type') || 'all');
  const [topic, setTopic] = useState(searchParams.get('topic') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'relevance');
  const [hasAccepted, setHasAccepted] = useState(searchParams.get('has_accepted') || '');
  const [dateFrom, setDateFrom] = useState(searchParams.get('date_from') || '');
  const [dateTo, setDateTo] = useState(searchParams.get('date_to') || '');
  
  const [results, setResults] = useState<{ questions: Question[]; users: UserResult[] }>({ questions: [], users: [] });
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  useEffect(() => {
    if (searchParams.get('q')) {
      performSearch();
    }
  }, [searchParams]);

  const performSearch = async (page = 1) => {
    setLoading(true);
    
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (type !== 'all') params.set('type', type);
    if (topic) params.set('topic', topic);
    if (sortBy !== 'relevance') params.set('sort', sortBy);
    if (hasAccepted) params.set('has_accepted', hasAccepted);
    if (dateFrom) params.set('date_from', dateFrom);
    if (dateTo) params.set('date_to', dateTo);
    params.set('page', page.toString());

    try {
      const response = await fetch(`/api/search/advanced?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setResults({ questions: data.questions || [], users: data.users || [] });
        setTopics(data.filters?.topics || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
      }
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (type !== 'all') params.set('type', type);
    if (topic) params.set('topic', topic);
    if (sortBy !== 'relevance') params.set('sort', sortBy);
    if (hasAccepted) params.set('has_accepted', hasAccepted);
    if (dateFrom) params.set('date_from', dateFrom);
    if (dateTo) params.set('date_to', dateTo);

    router.push(`/search?${params.toString()}`);
    performSearch();
  };

  const clearFilters = () => {
    setType('all');
    setTopic('');
    setSortBy('relevance');
    setHasAccepted('');
    setDateFrom('');
    setDateTo('');
  };

  const stripHtml = (html: string) => html.replace(/<[^>]*>/g, '').slice(0, 200);

  const hasActiveFilters = type !== 'all' || topic || sortBy !== 'relevance' || hasAccepted || dateFrom || dateTo;

  return (
    <div className="container mx-auto px-4 py-8" data-testid="advanced-search-page">
      {/* Search Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-4">Search</h1>
        
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search questions, answers, and users..."
              className="pl-10 h-12"
              data-testid="search-input"
            />
          </div>
          <Button type="submit" size="lg" data-testid="search-submit">
            Search
          </Button>
          <Button 
            type="button" 
            variant="outline" 
            size="lg"
            onClick={() => setShowFilters(!showFilters)}
            className={hasActiveFilters ? 'border-purple-500 text-purple-600' : ''}
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
            {hasActiveFilters && <span className="ml-1 bg-purple-600 text-white text-xs px-1.5 rounded-full">!</span>}
          </Button>
        </form>

        {/* Filters Panel */}
        {showFilters && (
          <Card className="mt-4" data-testid="filters-panel">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Filters</h3>
                {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-1" />
                    Clear All
                  </Button>
                )}
              </div>
              
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Type</label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger data-testid="filter-type">
                      <SelectValue placeholder="All types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="questions">Questions</SelectItem>
                      <SelectItem value="users">Users</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Topic</label>
                  <Select value={topic || "all"} onValueChange={(val) => setTopic(val === "all" ? "" : val)}>
                    <SelectTrigger data-testid="filter-topic">
                      <SelectValue placeholder="All topics" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All topics</SelectItem>
                      {topics.map(t => (
                        <SelectItem key={t.slug} value={t.slug}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Sort By</label>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger data-testid="filter-sort">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="relevance">Relevance</SelectItem>
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                      <SelectItem value="votes">Most Votes</SelectItem>
                      <SelectItem value="answers">Most Answers</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Has Answer</label>
                  <Select value={hasAccepted || "any"} onValueChange={(val) => setHasAccepted(val === "any" ? "" : val)}>
                    <SelectTrigger data-testid="filter-accepted">
                      <SelectValue placeholder="Any" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">Any</SelectItem>
                      <SelectItem value="true">Accepted Answer</SelectItem>
                      <SelectItem value="false">No Accepted Answer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    <Calendar className="h-4 w-4 inline mr-1" />
                    From Date
                  </label>
                  <Input 
                    type="date" 
                    value={dateFrom} 
                    onChange={(e) => setDateFrom(e.target.value)}
                    data-testid="filter-date-from"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    <Calendar className="h-4 w-4 inline mr-1" />
                    To Date
                  </label>
                  <Input 
                    type="date" 
                    value={dateTo} 
                    onChange={(e) => setDateTo(e.target.value)}
                    data-testid="filter-date-to"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </div>
      ) : (
        <>
          {/* Results Summary */}
          {(results.questions.length > 0 || results.users.length > 0) && (
            <p className="text-gray-600 mb-4">
              Found {pagination.total} results for "{searchParams.get('q')}"
            </p>
          )}

          {/* Users Section */}
          {results.users.length > 0 && (type === 'all' || type === 'users') && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <User className="h-5 w-5" />
                Users
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {results.users.map((user) => (
                  <Link key={user.user_id} href={`/profile/${user.username}`}>
                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={user.avatar_url} />
                            <AvatarFallback>{user.username[0]?.toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="font-medium truncate">@{user.username}</span>
                              {user.is_verified && (
                                <CheckCircle className="h-4 w-4 text-blue-500 flex-shrink-0" />
                              )}
                            </div>
                            {user.full_name && (
                              <p className="text-sm text-gray-600 truncate">{user.full_name}</p>
                            )}
                            <p className="text-sm text-purple-600">{user.reputation} reputation</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Questions Section */}
          {results.questions.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Questions
              </h2>
              <div className="space-y-4">
                {results.questions.map((question) => (
                  <Card key={question.question_id} data-testid={`result-${question.question_id}`}>
                    <CardContent className="p-6">
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center gap-2 text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <ThumbsUp className="h-4 w-4" />
                            {question.upvotes || 0}
                          </div>
                          <div className="flex items-center gap-1">
                            <MessageSquare className="h-4 w-4" />
                            {question.answer_count || 0}
                          </div>
                          {question.has_accepted_answer && (
                            <CheckCircle className="h-5 w-5 text-green-500" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <Link href={`/questions/${question.slug}`}>
                            <h3 className="font-semibold text-lg hover:text-purple-600 line-clamp-2">
                              {question.title}
                            </h3>
                          </Link>
                          <p className="text-gray-600 text-sm mt-1 line-clamp-2">
                            {stripHtml(question.content)}
                          </p>
                          <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                            {question.author && (
                              <Link href={`/profile/${question.author.username}`} className="flex items-center gap-1 hover:text-purple-600">
                                <Avatar className="h-5 w-5">
                                  <AvatarImage src={question.author.avatar_url} />
                                  <AvatarFallback>{question.author.username[0]?.toUpperCase()}</AvatarFallback>
                                </Avatar>
                                @{question.author.username}
                              </Link>
                            )}
                            <span>{formatDate(question.created_at)}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex justify-center gap-2 mt-8">
                  <Button
                    variant="outline"
                    disabled={pagination.page <= 1}
                    onClick={() => performSearch(pagination.page - 1)}
                  >
                    Previous
                  </Button>
                  <span className="flex items-center px-4 text-sm text-gray-600">
                    Page {pagination.page} of {pagination.pages}
                  </span>
                  <Button
                    variant="outline"
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => performSearch(pagination.page + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* No Results */}
          {searchParams.get('q') && results.questions.length === 0 && results.users.length === 0 && !loading && (
            <Card>
              <CardContent className="text-center py-12">
                <Search className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No results found</h3>
                <p className="text-gray-600 mb-4">
                  Try adjusting your search or filters to find what you're looking for.
                </p>
                <Link href="/ask">
                  <Button>Ask a Question</Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

export default function AdvancedSearchPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto px-4 py-12 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    }>
      <AdvancedSearchContent />
    </Suspense>
  );
}
