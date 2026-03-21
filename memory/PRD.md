# WeboAsk Next.js 14 Migration - PRD

## Original Problem Statement
Rebuild the WeboAsk Q&A platform from React.js to Next.js 14 with App Router for proper SSR and SEO. The original codebase was at GitHub (sasmitakhatoi111-lang/Sasmita-111, branch: conflict_210326_1032).

## User Personas
1. **Questioners**: Users who ask questions and seek answers
2. **Answerers**: Community members who provide answers
3. **Moderators/Admins**: Users who manage content and community
4. **Anonymous Visitors**: SEO traffic, browsing without accounts

## Core Requirements (Static)
- Next.js 14 with App Router architecture
- Full-stack within Next.js (no separate backend)
- MongoDB database (test_database)
- Server-side rendering for SEO-critical pages
- JWT + Google OAuth authentication
- Purple/pink gradient theme matching original

## What's Been Implemented

### Phase 1 - MVP Complete ✅ (March 21, 2026)
1. **Authentication System**
   - JWT-based email/password login/signup
   - Emergent-managed Google OAuth integration
   - Session management with httpOnly cookies

2. **Core Pages with SSR**
   - Homepage with hero, stats, recent questions
   - Question detail page with answers
   - Topic listing and detail pages
   - User profile pages
   - Search page
   - Leaderboard page
   - Ask question page

3. **SEO Implementation**
   - Server-rendered metadata (title, description, OG tags)
   - Canonical URLs on all pages
   - Dynamic sitemap.xml generation
   - robots.txt configuration
   - JSON-LD structured data for QAPage schema

### Phase 2 - P0 & P1 Features Complete ✅ (March 21, 2026)
4. **Likes System**
   - `/api/likes` - Toggle likes on questions/answers
   - Reputation points (+10 for receiving upvotes)
   - Like status tracking per user
   - Real-time like counts

5. **Comments System**
   - `/api/comments` - Comments on questions and answers
   - Inline comment display and submission
   - Nested comments UI

6. **Notifications System**
   - `/api/notifications` - User notifications
   - Mark as read (individual or all)
   - Notification types: new_answer, upvote, answer_accepted, new_comment
   - `/notifications` page with full notification list

7. **User Settings**
   - `/settings/notifications` - Email notification preferences
   - `/settings/profile` - Profile editing (name, bio, avatar, employment, etc.)
   - `/settings/privacy` - Privacy settings (profile visibility, show email)
   - `/api/users/me` - Profile update API
   - `/api/users/me/settings` - Settings update API

8. **Topic Following**
   - `/api/topics/[slug]/follow` - Follow/unfollow topics
   - Follower count tracking

9. **Saved Questions**
   - `/api/saved` - Save/unsave questions
   - `/saved` page - View all saved questions

### Phase 3 - P2 Features Complete ✅ (March 21, 2026)
10. **Rich Text Editor**
    - TipTap-based editor with full toolbar
    - Features: Bold, Italic, Underline, Headings (H1, H2), Bullet List, Numbered List, Code Block, Links, Undo/Redo
    - Integrated into Ask Question page (`/ask`)
    - Integrated into Answer form on Question detail page
    - HTML content storage and rendering

11. **Admin Dashboard**
    - `/admin` - Main dashboard with stats overview
    - `/admin/users` - User management (verify, ban, make admin, delete)
    - `/admin/topics` - Topic management (add, edit, delete, toggle featured)
    - Admin-only access with role checking
    - Stats API at `/api/admin/stats`

12. **Achievements System**
    - 13 achievement types defined
    - Progress tracking and points system
    - Achievement unlocking on user actions
    - Notifications for new achievements
    - `/achievements` page with earned/locked display
    - `/api/achievements` - List and check achievements

13. **Email Notifications (Resend)**
    - `/lib/email.ts` - Email service with Resend integration
    - Email templates for: new answers, accepted answers, upvotes, achievements
    - Settings-aware notifications (respects user preferences)
    - Branded email design with WeboAsk styling

### Phase 4 - P3 Features Complete ✅ (March 21, 2026)
14. **Image Uploads (Cloudinary)**
    - `/api/cloudinary/signature` - Signed upload endpoint
    - `ImageUploadButton` component integrated into Rich Text Editor
    - Supports folders: uploads, questions, answers, avatars
    - Max 10MB file size, JPEG/PNG/GIF/WebP formats
    - Progress indicator during upload
    - CDN-optimized image delivery

15. **@Mentions in Rich Text Editor**
    - TipTap Mention extension with custom suggestion
    - `/api/users/search` - User search API for autocomplete
    - `MentionList` dropdown component with avatars
    - Mentions render as clickable profile links
    - Keyboard navigation support (arrow keys, enter)

16. **Real-time Notifications**
    - `RealtimeProvider` context with polling (30s interval)
    - Unread notification badge in header
    - Auto-refresh on tab visibility change
    - Mark as read (individual and bulk)
    - Background polling when user is authenticated

17. **Production Topics (20 Categories)**
    - Technology, Career & Jobs, Travel, Relationships, Philosophy
    - Science, Entertainment, Sports, Education, News & Politics
    - Home & Garden, Business & Finance, Money & Investing
    - Food & Cooking, Arts & Culture, Health & Fitness
    - Digital Marketing, AI Tools, General Discussion, Personal Development
    - First 6 topics marked as Featured

### Phase 5 - Missing Features Complete ✅ (March 21, 2026)
18. **Password Reset Flow**
    - `/forgot-password` - Request password reset page
    - `/reset-password` - Reset password with token page
    - `/api/auth/forgot-password` - Generate reset token and email
    - `/api/auth/reset-password` - Validate token and update password
    - Secure token hashing (SHA256) with 1-hour expiry

19. **Email Verification System**
    - `/verify-email` - Verify email with token page
    - `/api/auth/send-verification` - Send verification email
    - `/api/auth/verify-email` - Validate token and mark verified
    - Secure token hashing (SHA256) with 24-hour expiry
    - Awards "Verified" achievement badge on completion

20. **Legal Pages**
    - `/privacy` - Privacy Policy
    - `/terms` - Terms of Service
    - `/cookie-policy` - Cookie Policy
    - `/community-guidelines` - Community Guidelines
    - SEO metadata on all pages

21. **About & Contact Pages**
    - `/about` - Company info with stats, mission, values, features
    - `/contact` - Contact form with email options
    - Form validation and success feedback

22. **Reports & Content Moderation**
    - `/api/reports` - Create reports, list (admin)
    - `/api/reports/[reportId]` - Update report status (admin)
    - `ReportButton` component for questions, answers, comments
    - `/admin/moderation` - Moderation queue with actions (warn, delete, dismiss)
    - Report reasons: spam, harassment, hate speech, misinformation, inappropriate, copyright, other

23. **Analytics Dashboard**
    - `/api/admin/analytics` - Aggregate analytics data
    - `/admin/analytics` - Visual dashboard with charts
    - Activity overview (questions, answers, new users per day)
    - Top topics by questions
    - Top contributors by reputation
    - Time range selector (7d, 30d, 90d)

24. **Onboarding & Avatar Components**
    - `OnboardingModal` - Multi-step new user onboarding
    - `AvatarCropModal` - Image crop with zoom/rotate for avatars
    - Progress indicators and topic selection

### Phase 6 - P4 Features Complete ✅ (March 21, 2026)
25. **Question Drafts (Auto-save)**
    - `/api/drafts` - CRUD API for drafts
    - `/drafts` - User's drafts listing page
    - `useDraft` hook with 3-second debounce auto-save
    - Draft status indicator in Ask page
    - Load draft from URL (`/ask?draft=<id>`)
    - Delete draft after successful submission

26. **Share Functionality**
    - `ShareButton` component with dropdown
    - Twitter/X, Facebook, LinkedIn sharing
    - Email share with subject and body
    - Copy link to clipboard
    - Native Web Share API support (mobile)

27. **Advanced Search with Filters**
    - `/api/search/advanced` - Full-text search API
    - `/search` - Search page with filters panel
    - Type filter (all, questions, users)
    - Topic filter dropdown
    - Sort options (relevance, newest, oldest, votes, answers)
    - Has Accepted Answer filter
    - Date range filters (from/to)
    - Pagination support
    - MongoDB text index for efficient search

### Phase 7 - URL Structure Migration ✅ (March 21, 2026)
28. **SEO-Friendly URL Structure**
    - New routes: `/q/[slug]` (questions), `/t/[slug]` (topics), `/u/[username]` (profiles)
    - 301 redirects from old URLs (/questions, /topics, /profile)
    - Updated sitemap.ts with new URL structure
    - Updated all canonical tags
    - Updated JSON-LD structured data
    - Updated all internal links across components:
      - QuestionCard, TopicCard, Header, RichTextEditor (@mentions)
      - Admin pages (dashboard, users, topics, analytics)
      - Search page, Leaderboard, Homepage sidebar
      - Question page breadcrumbs and related questions

### Phase 8 - Breadcrumb & Feed System ✅ (March 21, 2026)
29. **BreadcrumbList Schema for SEO**
    - JSON-LD BreadcrumbList schema on `/q/[slug]` question pages
    - JSON-LD BreadcrumbList schema on `/t/[slug]` topic pages
    - Visual breadcrumb: Home > Topic > Question (desktop), Home > Topic (mobile)
    - Proper position numbering and itemListElement structure
    - SSR for search engine crawling

30. **Homepage Feed Expansion**
    - `/api/feed` - Feed API with 4 feed types
    - Feed tabs: For You, Following, Explore, Trending
    - FeedCard component with author info, content preview, stats
    - Infinite scroll pagination with IntersectionObserver
    - Engagement-based trending algorithm (likes + answers*2 + views*0.1 + recency)
    - Personalized feed based on followed topics
    - Empty states with appropriate CTAs

### Phase 9 - Follow Topics, Notifications & Dark Mode ✅ (March 21, 2026)
31. **Follow Topics UI**
    - `/api/topics/follow` - GET status, POST follow/unfollow
    - `FollowTopicButton` component with loading states
    - Guest users see toast prompt to login
    - Follower count updates in real-time
    - `TopicHeader` component with Follow + Ask Question buttons

32. **Activity Notifications (v1)**
    - `/lib/notifications.ts` - Notification helper functions
    - `notifyTopicFollowers()` - Batch notify on new questions
    - `NotificationBell` component with dropdown in header
    - Unread count badge, mark all read functionality
    - Achievement notifications displayed
    - 60-second polling for new notifications

33. **Personalized Feed (v1)**
    - "For You" feed: 60% from followed topics, 40% trending discovery
    - "Following" feed: Only content from followed topics
    - `getPersonalizedTrending()` - Discovery algorithm excludes followed topics
    - Interleaved content (2 followed, 1 discovery)
    - Feed source tracking (following vs discover)

34. **Dark Mode**
    - `ThemeProvider` with system preference detection
    - `ThemeToggle` dropdown (Light/Dark/System)
    - CSS variables in globals.css for light/dark themes
    - localStorage persistence
    - Flash prevention with inline script
    - Meta theme-color updates for mobile browsers

### Phase 10 - Strong Q&A Answer Experience ✅ (March 21, 2026)
35. **Accepted Answer Feature**
    - `/api/answers/[answerId]/accept` - Toggle accept/unaccept endpoint
    - Only question author can accept answers (403 for others)
    - Only one accepted answer per question (auto-unaccepts previous)
    - Toggle behavior: click again to unaccept
    - Reputation awards: +15 to answerer, +2 to question author
    - Duplicate prevention for reputation awards
    - Notification to answer author on accept

36. **Top Rated Answer Sorting**
    - Sort by: Top (likes + recency tiebreaker), Newest, Oldest
    - Accepted answer always appears first regardless of sort
    - "Top Voted" badge on highest-rated non-accepted answer
    - Vote count prominently displayed

37. **Answer UI/UX Enhancements**
    - Green "Accepted Answer" badge with checkmark icon
    - Amber "Top Voted" badge with trophy icon
    - Accept button only visible to question owner
    - Loading state during accept action
    - Clean card layout with proper dark mode support
    - Mobile-responsive vote/accept column

### Phase 11 - Upvote/Downvote Voting System ✅ (March 21, 2026)
38. **Voting API Implementation**
    - `/api/votes` - GET vote status, POST to cast/change votes
    - Support for questions and answers (target_type: 'question' | 'answer')
    - Vote types: 'up' (upvote) and 'down' (downvote)
    - Toggle behavior: same vote type removes vote
    - Switch behavior: upvote to downvote and vice versa
    - Self-voting prevention (cannot vote on own content)
    - Migration from like_count to upvote_count/downvote_count

39. **Reputation System Integration**
    - +10 reputation for receiving upvote
    - -5 reputation for receiving downvote
    - +15 reputation for switching from downvote to upvote
    - -15 reputation for switching from upvote to downvote
    - Reputation events tracked in reputation_events collection

40. **Voting UI Components**
    - `QuestionVoteButton` - Client component for question voting
    - `FeedCard` - Updated with upvote/downvote buttons
    - `QuestionPageClient` - Updated answer voting with up/down buttons
    - Button states: green (upvoted), red (downvoted), gray (neutral)
    - Real-time score updates after voting
    - Score display showing net votes (upvotes - downvotes)

### Phase 12 - Edit/Delete Questions & Answers ✅ (March 21, 2026)
41. **Edit Question API**
    - `/api/questions/[slug]/edit` - PUT to update question
    - Requires authentication (401 for unauthenticated)
    - Only owner or admin can edit (403 for non-owner)
    - Validates title minimum 10 characters
    - Validates content minimum 30 characters
    - Updates title, content, tags, and updated_at timestamp

42. **Delete Question API**
    - `/api/questions/[slug]/edit` - DELETE to soft delete
    - Requires authentication (401 for unauthenticated)
    - Only owner or admin can delete (403 for non-owner)
    - Soft deletes question (is_deleted flag)
    - Also soft deletes all answers to the question
    - Records deleted_at timestamp and deleted_by user

43. **Edit Answer API**
    - `/api/answers/[answerId]/edit` - PUT to update answer
    - Requires authentication (401 for unauthenticated)
    - Only owner or admin can edit (403 for non-owner)
    - Validates content minimum 30 characters
    - Updates content and updated_at timestamp

44. **Delete Answer API**
    - `/api/answers/[answerId]/edit` - DELETE to soft delete
    - Requires authentication (401 for unauthenticated)
    - Only owner or admin can delete (403 for non-owner)
    - Soft deletes answer (is_deleted flag)
    - Decrements question answer_count
    - Updates has_accepted_answer if deleted answer was accepted

45. **Profile Edit/Delete UI**
    - `ProfileContent` - Questions tab with edit/delete buttons
    - `AnswersContent` - Answers tab with edit/delete buttons
    - Edit/Delete buttons only visible to profile owner
    - Edit dialogs with RichTextEditor and character validation
    - Delete dialogs with confirmation warnings
    - Real-time UI updates after edit/delete operations

## API Routes Implemented
- `/api/auth/login` - User login
- `/api/auth/signup` - User registration
- `/api/auth/logout` - Session termination
- `/api/auth/me` - Current user info
- `/api/auth/session` - OAuth session exchange
- `/api/questions` - List/create questions
- `/api/questions/[slug]` - Question details
- `/api/answers` - Create answers
- `/api/answers/[answerId]/accept` - Accept answer
- `/api/votes` - Upvote/Downvote system (GET status, POST vote)
- `/api/questions/[slug]/edit` - Edit/Delete question (PUT/DELETE)
- `/api/answers/[answerId]/edit` - Edit/Delete answer (PUT/DELETE)
- `/api/topics` - List topics
- `/api/topics/[slug]` - Topic details
- `/api/topics/[slug]/follow` - Follow/unfollow topic
- `/api/likes` - Toggle likes
- `/api/comments` - List/create comments
- `/api/notifications` - List/mark read notifications
- `/api/users/me` - Get/update profile
- `/api/users/me/settings` - Get/update settings
- `/api/saved` - List/toggle saved questions
- `/api/admin/stats` - Admin dashboard statistics
- `/api/admin/users` - User management (admin only)
- `/api/admin/topics` - Topic management (admin only)
- `/api/achievements` - Achievements list and checking
- `/api/cloudinary/signature` - Cloudinary signed upload
- `/api/users/search` - User search for @mentions
- `/api/auth/forgot-password` - Password reset request
- `/api/auth/reset-password` - Password reset completion
- `/api/auth/send-verification` - Send email verification
- `/api/auth/verify-email` - Verify email token
- `/api/reports` - Reports CRUD
- `/api/reports/[reportId]` - Report management
- `/api/admin/analytics` - Analytics data
- `/api/drafts` - Question drafts CRUD
- `/api/search/advanced` - Advanced search with filters

## Prioritized Backlog

### P1 - Completed ✅
All core features have been implemented including Follow Topics, Notifications, Personalized Feed, Dark Mode, and Upvote/Downvote System.

### P5 - Future Enhancements
- [ ] Full WebSocket implementation (replace polling)
- [ ] Personalized feed algorithm
- [ ] Content export
- [ ] Dark mode
- [ ] Mobile app (React Native)
- [ ] API rate limiting
- [ ] Advanced spam detection

## Tech Stack
- **Framework**: Next.js 14.2.35 (App Router)
- **Database**: MongoDB 7.x
- **Auth**: Jose (JWT), Emergent OAuth
- **UI**: Tailwind CSS, Radix UI, Lucide Icons, TipTap Rich Text Editor
- **State**: React Context (AuthProvider, RealtimeProvider)
- **Email**: Resend
- **Image Storage**: Cloudinary

## Environment Configuration
```
MONGODB_URI=mongodb://localhost:27017
DB_NAME=test_database
JWT_SECRET=qa-platform-secret-key-change-in-production-2024
NEXT_PUBLIC_APP_URL=https://weboask.com
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_PzPtM8k8_5DYGCi2j4FB3sL7LnZMeUyJB
```

## Test Credentials
- **Admin User**: admin@weboask.com / Santosh@7751
