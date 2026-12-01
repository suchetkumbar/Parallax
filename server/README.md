# Parallax Backend Server

Backend API server for the Parallax multiverse social network.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
Copy `.env` from the root directory or create one with:
```
DATABASE_URL="postgresql://user:password@localhost:5432/parallax?schema=public"
JWT_SECRET="your-secret-key"
OPENAI_API_KEY="your-openai-key"
# Optional: override the models (both default to gpt-4o)
# OPENAI_SIMULATION_MODEL="gpt-4o"
# OPENAI_CHAT_MODEL="gpt-4o"
PORT=3001
```

3. Set up database:
```bash
npm run db:generate
npm run db:push
```

4. Start development server:
```bash
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new account
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/refresh` - Refresh token

### User
- `GET /api/user/profile` - Get user profile
- `PATCH /api/user/profile` - Update profile
- `PATCH /api/user/preferences` - Update preferences
- `PATCH /api/user/onboarding` - Complete onboarding

### Timelines
- `GET /api/timeline/list` - List active timelines (`?archived=true` for archived ones)
- `GET /api/timeline/:id` - Get timeline details
- `POST /api/timeline/create` - Create timeline
- `POST /api/timeline/split` - Split timeline at decision point
- `POST /api/timeline/merge-preview` - Preview merge
- `POST /api/timeline/merge-commit` - Commit merge
- `POST /api/timeline/onboarding-split` - Onboarding demo split
- `POST /api/timeline/:id/archive` - Archive a timeline and its branches (not the prime timeline)
- `POST /api/timeline/:id/restore` - Restore an archived timeline and its branches

### Posts
- `GET /api/posts` - List posts (optional ?timeline_id=xxx)
- `GET /api/posts/:id` - Get post details
- `POST /api/posts/create` - Create post
- `PATCH /api/posts/:id` - Update post
- `DELETE /api/posts/:id` - Delete post
- `POST /api/posts/:id/react` - React to post
- `POST /api/posts/:id/comment` - Comment on post

### AI Features
- `POST /api/ai/simulate-timeline` - Simulate timeline outcome (preview, nothing saved)
- `POST /api/ai/predict-future` - Preview the next 30 days of a timeline (`{ timelineId }`, nothing saved)

AI routes are limited to 30 requests per hour. When the model fails twice to return valid output, the route responds `502` with a message the UI can show, and nothing is written.

### Ghost Mode
- `POST /api/ghost/initialize` - Initialize ghost mode
- `GET /api/ghost/history?timelineId=` - Saved conversation with a timeline's alternate self
- `DELETE /api/ghost/history?timelineId=` - Clear that conversation
- `POST /api/ghost/chat` - Send `{ timelineId, message }`; history is loaded server-side and both turns are saved

### Paradoxes
- `GET /api/paradox/list` - List paradoxes
- `POST /api/paradox/resolve` - Resolve paradox

### Analytics
- `GET /api/analytics/timeline-stats` - Get timeline statistics
- `GET /api/analytics/explorer-score` - Get explorer score

## WebSocket Events

### Client → Server
- `subscribe-timeline` - Subscribe to timeline updates
- `unsubscribe-timeline` - Unsubscribe from timeline

### Server → Client
- `new-post` - New post created
- `timeline-split` - Timeline split occurred
- `paradox-detected` - Paradox detected
- `friend-timeline-update` - Friend activity update
