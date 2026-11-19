# Kampnexa — Your Campus. Your Next Move.

Kampnexa is India's multi-college student platform combining a **campus marketplace** (buying and selling second-hand books, electronics, hostel essentials, cycles, and lab gear directly with peers on campus) with a **careers and opportunities board** (internships, fresher jobs, part-time work, hackathons, and scholarships).

This project was built with React 19, TanStack Start, TanStack Router, and Tailwind CSS v4.

---

## Getting Started

### Prerequisites

- Node.js 18+ (tested with Node 20 / 22 / 24)
- npm or bun

### Local Development

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Start the development server**:

   ```bash
   npm run dev
   ```

   Open your browser at `http://localhost:3000`.

3. **Run tests**:

   ```bash
   npm test
   ```

4. **Production build**:
   ```bash
   npm run build
   ```

---

## Route Architecture

File-based routing is powered by TanStack Router:

### Public Routes

- `/`: Landing page with hero illustration, featured marketplace items, popular opportunities, trust & safety rules, and platform benefits.
- `/login`: Multi-option login flow (Google, college email, phone number) running in local demo mode.
- `/signup`: Account creation flow leading to campus onboarding.
- `/verify-college`: Cascading state → city → campus selector and verification simulation.
- `/complete-profile`: Academic course, year, graduation date, skills, and privacy preferences setup.

### Student Portal (`/student/*`)

- `/student/dashboard`: Student command center with verification badge, quick shortcuts, spotlight banner, recommendations, and recent activity.
- `/student/marketplace`: Filterable campus marketplace with category chips, condition filters, college picker, and cumulative pagination.
- `/student/marketplace/$listingId`: Product detail page with photo gallery, seller masked verification, in-app chat launch, and reporting.
- `/student/sell`: Form to post second-hand products with image preview, pricing, and college pickup location.
- `/student/opportunities`: Searchable opportunities board with tabs (All, Internship, Job, Part-time, Hackathon, Scholarship, Ambassador).
- `/student/opportunities/$opportunityId`: Opportunity detail view with compensation, responsibilities, eligibility, and 1-tap application.
- `/student/applications`: Application status tracker across Applied, Under review, Interview, Offered, and Rejected stages.
- `/student/resume`: Drag-and-drop resume upload and management (PDF, DOC, DOCX up to 5 MB).
- `/student/saved`: Bookmarks tabbed by Products and Opportunities.
- `/student/messages`: In-app chat interface between student buyers and sellers for coordinating safe campus handovers.
- `/student/notifications`: Campus alerts, application updates, and recommendation notifications with unread filtering.
- `/student/profile`: View and update student profile, manage skills tags, toggle contact privacy settings, and demo state reset.

---

## Features Requiring a Production Backend

In this frontend build, all user state, listings, applications, chats, and notifications are stored locally in the browser (`localStorage`). For production deployment, the following backend systems are required:

1. **Authentication & Session Management**:
   - Secure server-side auth provider (e.g. Supabase Auth / NextAuth / OAuth 2.0 with Google & college SSO).
   - HTTP-only session cookies and JWT verification.
2. **Campus Verification Service**:
   - Verification of student affiliation via `.ac.in` / `.edu.in` institutional email OTPs or automated college ID card verification.
3. **Database & Full-Text Search**:
   - Relational database (PostgreSQL / MySQL) for users, verified colleges, marketplace listings, and job postings.
   - Search indexing (e.g., PostgreSQL `tsvector`, Meilisearch, or Algolia) for campus-level geo-queries.
4. **Cloud Object Storage (CDN)**:
   - S3-compatible storage (Cloudflare R2, AWS S3, Supabase Storage) for product photos and student resume PDFs with presigned upload URLs.
5. **Real-Time Campus Messaging**:
   - WebSockets or Supabase Realtime channels for real-time peer-to-peer student chat and push notifications.
6. **Employer / Recruiter Portal**:
   - Employer dashboard to review applications, view applicant resumes, schedule interviews, and update statuses.
7. **Moderation & Trust Safety**:
   - Admin moderation dashboard to review reported listings, handle content disputes, and enforce campus safety policies.
