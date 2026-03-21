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

## What's Been Implemented (March 21, 2026)

### Phase 1 - MVP Complete ✅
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

3. **API Routes**
   - `/api/auth/login` - User login
   - `/api/auth/signup` - User registration
   - `/api/auth/logout` - Session termination
   - `/api/auth/me` - Current user info
   - `/api/auth/session` - OAuth session exchange
   - `/api/questions` - List/create questions
   - `/api/questions/[slug]` - Question details
   - `/api/answers` - Create answers
   - `/api/answers/[answerId]/accept` - Accept answer
   - `/api/topics` - List topics
   - `/api/topics/[slug]` - Topic details

4. **SEO Implementation**
   - Server-rendered metadata (title, description, OG tags)
   - Canonical URLs on all pages
   - Dynamic sitemap.xml generation
   - robots.txt configuration
   - JSON-LD structured data for QAPage schema

5. **UI Components**
   - Header with search, navigation, user menu
   - Footer with links
   - Question cards with stats
   - Topic cards with question counts
   - Avatar, Badge, Button, Card, Dialog, Tabs, etc.

## Prioritized Backlog

### P0 - Critical (Next Session)
- [ ] Seed existing data migration from original database
- [ ] Notifications system
- [ ] Comments on answers
- [ ] Like/upvote functionality

### P1 - High Priority
- [ ] User settings page
- [ ] Profile editing
- [ ] Topic following
- [ ] Save/bookmark questions
- [ ] Rich text editor for questions/answers

### P2 - Medium Priority
- [ ] Achievements system
- [ ] Reputation history
- [ ] Admin dashboard
- [ ] Content moderation
- [ ] Email notifications (Resend integration ready)

### P3 - Nice to Have
- [ ] Real-time updates (WebSocket)
- [ ] Question drafts
- [ ] Image uploads
- [ ] @mentions
- [ ] Share functionality

## Tech Stack
- **Framework**: Next.js 14.2.35 (App Router)
- **Database**: MongoDB 7.x
- **Auth**: Jose (JWT), Emergent OAuth
- **UI**: Tailwind CSS, Radix UI, Lucide Icons
- **State**: React Context (AuthProvider)

## Environment Configuration
```
MONGODB_URI=mongodb://localhost:27017
DB_NAME=test_database
JWT_SECRET=qa-platform-secret-key-change-in-production-2024
NEXT_PUBLIC_APP_URL=https://weboask.com
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_PzPtM8k8_5DYGCi2j4FB3sL7LnZMeUyJB
```

## Test Coverage
- Backend API: 91% (10/11 tests passed)
- Frontend: 100% (all core functionality working)
- See `/app/test_reports/iteration_1.json` for details
