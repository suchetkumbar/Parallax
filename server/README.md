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
ANTHROPIC_API_KEY="your-anthropic-key"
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
- `GET /api/timeline/list` - List all timelines
- `GET /api/timeline/:id` - Get timeline details
- `POST /api/timeline/create` - Create timeline
- `POST /api/timeline/split` - Split timeline at decision point
- `POST /api/timeline/merge-preview` - Preview merge
- `POST /api/timeline/merge-commit` - Commit merge
- `POST /api/timeline/onboarding-split` - Onboarding demo split

### Posts
- `GET /api/posts` - List posts (optional ?timeline_id=xxx)
- `GET /api/posts/:id` - Get post details
- `POST /api/posts/create` - Create post
- `PATCH /api/posts/:id` - Update post
- `DELETE /api/posts/:id` - Delete post
- `POST /api/posts/:id/react` - React to post
- `POST /api/posts/:id/comment` - Comment on post

### AI Features
- `POST /api/ai/simulate-timeline` - Simulate timeline outcome
- `POST /api/ai/predict-future` - Predict future events

### Ghost Mode
- `POST /api/ghost/initialize` - Initialize ghost mode
- `POST /api/ghost/chat` - Chat with alternate self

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
