# Rocks Dashboard TODO

## Database & Backend
- [x] Database schema: rocks, subtasks, milestones, comments tables
- [x] Seed script with 6 example rocks (3 Jack, 3 Daniel, 1 Darko placeholder)
- [x] tRPC router: rocks CRUD (list, get, create, update, delete, archive)
- [x] tRPC router: subtasks (list, toggle complete, create, delete)
- [x] tRPC router: milestones (list, update status, create, delete)
- [x] tRPC router: comments (list, create with @mention)
- [x] tRPC router: dashboard stats (team progress, individual progress, at-risk)
- [x] Auto-calculate rock progress from subtask completion
- [x] Role-based permission guards (owner-only edit, admin-only create/archive)

## Frontend - Layout & Theme
- [x] Global theme: elegant palette, Inter font, refined spacing
- [x] AppLayout with sidebar navigation
- [x] Navigation items: Dashboard, Rocks, Timeline, At Risk, Reminders, Digest
- [x] Responsive sidebar (collapsible on mobile)
- [x] Live at-risk count badge in sidebar

## Frontend - Team Dashboard (Landing Page)
- [x] Team header with quarter and team progress bar
- [x] Three-column person cards (Jack, Darko, Daniel)
- [x] Per-person progress bar and rock count
- [x] Rock list per person with color-coded status dots
- [x] Upcoming milestones section (next 14 days)
- [x] At-risk rocks summary section
- [x] Last updated timestamp + refresh button

## Frontend - Individual Rock Cards View
- [x] Filter bar (by owner, status)
- [x] Rock card grid grouped by owner
- [x] Card: title, progress bar, status badge, deadline, subtask count
- [x] Expandable card: SMART objective, subtasks with checkboxes, milestones, comments
- [x] Progress auto-calculation on subtask toggle (optimistic update)
- [x] Milestone status update dropdown

## Frontend - Timeline / Gantt View
- [x] Horizontal timeline Jan–Mar 2026
- [x] Rock bars color-coded by owner (Jack=blue, Darko=green, Daniel=orange)
- [x] Milestone markers on timeline
- [x] Today line indicator
- [x] Progress fill overlay on bars

## Frontend - At-Risk Dashboard
- [x] Auto-filter: status=At Risk OR progress<50% with <30 days remaining
- [x] Risk level classification (critical/high/medium)
- [x] Red alert styling with days remaining
- [x] Summary stats (total, on track, at risk, completed)

## Frontend - Discord/Slack Reminders View
- [x] Pre-written weekly update message per person
- [x] Per-rock individual reminder messages
- [x] One-click copy-to-clipboard per message
- [x] Filter by owner

## Frontend - Weekly Digest Export
- [x] Formatted summary: team progress, milestones achieved, at-risk rocks, next week focus
- [x] One-click copy-to-clipboard
- [x] Preview rendered message
- [x] Summary stats cards

## Frontend - Comments / Updates Feed
- [x] Per-rock timestamped comment feed
- [x] @mention support (Jack, Darko, Daniel highlighted)
- [x] Add comment form (authenticated users only)

## Polish & Quality
- [x] Mobile-responsive layout (stacked cards, tap-friendly)
- [x] Smooth progress bar animations
- [x] Loading skeletons (shimmer)
- [x] Empty states
- [x] Vitest unit tests (14 tests passing)

## Deployment
- [x] Save checkpoint and publish

## Rock Management Tab (New Feature)
- [x] Add "tags" column to rocks table in schema + migrate
- [x] Add "quarter" selector to schema enum (Q1 2026, Q2 2026, Q3 2026, Q4 2026)
- [x] tRPC: updateRock with tags, status, deadline, quarter, smartObjective, manualProgress
- [x] tRPC: addSubtask, deleteSubtask per rock
- [x] tRPC: addMilestone, deleteMilestone per rock
- [x] Build /manage page: full CRUD table of all rocks with inline editing
- [x] Create Rock modal: title, owner, quarter, deadline, status, tags, SMART objective
- [x] Edit Rock modal/drawer: all fields + subtask manager + milestone manager
- [x] Delete Rock with confirmation dialog
- [x] Filter bar: by quarter, owner, status, tags
- [x] Quarter switcher (Q1 2026 / Q2 2026 / Q3 2026 / Q4 2026)
- [x] Sidebar nav item: "Manage Rocks" with Settings icon
- [x] Seed Q2 2026 rocks: 4 company rocks + 4 Jack + 4 Daniel + 3 Darko with all subtasks and milestones

## Active Quarter & Clear Rocks (New Feature)
- [x] Add app_settings table to schema (key/value store for activeQuarter)
- [x] tRPC: getActiveQuarter and setActiveQuarter procedures
- [x] tRPC: clearAllRocks admin procedure (delete all rocks, subtasks, milestones, comments)
- [x] AppLayout: sidebar quarter badge shows active quarter from DB, not hardcoded Q1 2026
- [x] Manage page: "Set as Active Quarter" button per quarter tab
- [x] Manage page: "Clear All Rocks" danger button (admin only, with confirmation)
- [x] Dashboard: use active quarter from DB as default, show quarter switcher
- [x] Rock Cards, Timeline, At-Risk, Reminders, Digest: all default to active quarter
- [x] React context: QuarterContext to share active quarter across all pages

## Discord Friday Reminders (Scheduled Task)
- [x] Add DISCORD_WEBHOOK_URL secret via webdev_request_secrets
- [x] Add POST /api/scheduled/discord-reminder endpoint (accepts scheduled task cookie auth)
- [x] Endpoint fetches active quarter rocks, builds rich Discord embed per person, posts to webhook
- [x] Configure Friday 9am scheduled task that calls the endpoint

## Send to Discord Button + Friday Schedule
- [x] Add tRPC mutation: reminders.sendToDiscord (admin-only, calls the Discord webhook)
- [x] Add "Send to Discord" button in Reminders page header with loading/success/error states
- [x] Configure Friday 9am recurring scheduled task

## Timeline Fix
- [x] Rebuild Timeline page with proper Gantt chart: horizontal scroll, vertical scroll, frozen left column, visible bars, milestone diamonds, today line, color-coded by owner
