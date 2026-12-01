# Parallax - Multiverse Social Network

Parallax is a revolutionary social network where every decision creates a new timeline. Explore alternate realities, chat with your alternate selves, and navigate the multiverse of possibilities.

## Features

- **Timeline Visualization**: View your timelines as subway maps, 3D constellations, or probability trees
- **Decision Points**: Create decision points that split into multiple timelines
- **AI-Powered Simulation**: Uses OpenAI (ChatGPT) to simulate realistic outcomes for each choice
- **Ghost Mode**: Chat with alternate versions of yourself from different timelines
- **Paradox Detection**: Automatically detects conflicts between timelines
- **Timeline Merging**: Combine multiple timelines into a unified reality
- **Real-time Updates**: WebSocket support for live timeline updates

## Tech Stack

### Frontend
- React 18 with TypeScript
- Vite for build tooling
- Zustand for state management
- React Router for navigation
- Tailwind CSS + shadcn/ui for styling
- GSAP for animations
- Three.js for 3D visualizations
- TanStack Query for data fetching

### Backend
- Node.js with Express
- TypeScript
- Prisma ORM with PostgreSQL
- Socket.IO for WebSockets
- OpenAI API (ChatGPT) for AI simulations
- JWT for authentication
- bcryptjs for password hashing

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL database
- OpenAI API key (for AI features)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Parallax
```

2. Install frontend dependencies:
```bash
npm install
```

3. Install backend dependencies:
```bash
cd server
npm install
cd ..
```

4. Set up environment variables:
- Copy `.env.example` to `server/.env` (the backend reads it from there) and to `.env` in the root (the frontend reads `VITE_API_URL`), then fill in your values:
  - `DATABASE_URL` - PostgreSQL connection string
  - `JWT_SECRET` - Secret key for JWT tokens
  - `OPENAI_API_KEY` - Your OpenAI API key
  - `PORT` - Backend server port (default: 3001)
  - `VITE_API_URL` - Backend API URL (default: http://localhost:3001/api)

5. Set up the database:
```bash
cd server
npm run db:generate
npm run db:push
cd ..
```

6. Start the development servers:

Terminal 1 (Backend):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend):
```bash
npm run dev
```

7. Open your browser:
- Frontend: http://localhost:8080
- Backend API: http://localhost:3001

## Project Structure

```
Parallax/
├── server/                 # Backend API server
│   ├── src/
│   │   ├── routes/        # API route handlers
│   │   ├── services/      # Business logic (AI, paradox detection)
│   │   ├── middleware/    # Auth middleware
│   │   ├── lib/           # Utilities (Prisma, OpenAI, JWT)
│   │   └── socket/        # WebSocket handlers
│   └── prisma/            # Database schema
├── src/                    # Frontend React app
│   ├── pages/             # Page components
│   ├── components/        # Reusable components
│   ├── stores/            # Zustand state stores
│   └── lib/               # Utilities (API client)
├── .env                   # Environment variables
├── Memory.md              # Development memory/log
└── Status.md              # User journey and specifications
```

## User Journey

1. **Landing Page** → Sign up or log in
2. **Onboarding** → Make your first choice (red pill/blue pill)
3. **Timeline View** → Explore your timelines, create posts, make decisions
4. **Decision Points** → Split timelines based on choices
5. **Ghost Mode** → Chat with alternate selves
6. **Paradox Resolution** → Resolve timeline conflicts

## API Documentation

See `server/README.md` for detailed API endpoint documentation.

## Development

- Frontend dev server: `npm run dev` (port 8080)
- Backend dev server: `cd server && npm run dev` (port 3001)
- Database studio: `cd server && npm run db:studio`
- Frontend tests: `npm test` (API client retry rules, colour helpers)
- Backend tests: `cd server && npm test` (auth, ownership checks, splitting, archiving, AI output validation, paradox detection). They mock the database and OpenAI, so they need neither.
- Lint: `npm run lint`

## Environment Variables

Required environment variables (see `.env.example`):
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT tokens (the server refuses to start without it)
- `OPENAI_API_KEY` - OpenAI API key (used for timeline simulation and Ghost Mode)
- `PORT` - Backend port (default: 3001)
- `VITE_API_URL` - Backend API URL

## Contributing

1. Follow the user journey map in `Status.md`
2. Update `Memory.md` with changes
3. Ensure all routes follow RESTful conventions
4. Use TypeScript for type safety
5. Follow existing code style

## License

[Your License Here]

## Acknowledgments

Built with love for exploring the multiverse of possibilities.
