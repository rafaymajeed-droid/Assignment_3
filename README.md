# AI-Powered Authentication Application

A full-stack authentication application built with SvelteKit, PostgreSQL, and Drizzle ORM. Features secure user registration, login, email verification, password reset, profile management, admin dashboard with role-based access control, AI chat interface powered by Google Gemini, and RAG (Retrieval Augmented Generation) system for document-based AI responses.

## 🚀 Features

### Core Authentication
- **User Registration** with email verification
- **Secure Login/Logout** with session management
- **Password Reset** via email with secure tokens
- **Email Verification** with expiring tokens
- **Profile Management** with update capabilities
- **OAuth Integration** with Google and GitHub providers

### AI Chat Interface
- **Protected Chat Page** with authentication required
- **Gemini AI Integration** using Vercel AI SDK
- **RAG System** - Upload documents and ask AI questions about them
- **File Upload Support** - Upload .txt files for AI to read and analyze
- **Vector Similarity Search** - Find relevant content using pgvector
- **Message Editing & Resending** - Edit previous messages and get new AI responses
- **Conversation Management** - Save and load chat conversations
- **Responsive UI** built with TailwindCSS
- **Error Handling** with user-friendly messages
- **Loading States** for better user experience

### Security Features
- **Password Hashing** using bcryptjs
- **Session-based Authentication** (no JWTs)
- **CSRF Protection** via SvelteKit
- **Role-Based Access Control (RBAC)**
- **Server-side Authorization** checks

### Admin Dashboard
- **User Management** - View all registered users
- **Role Management** - Promote/demote users to admin
- **User Deletion** - Remove user accounts
- **Statistics Dashboard** - User counts and verification status
- **Real-time Updates** - Live data refresh

### Technical Stack
- **Frontend**: SvelteKit 5, TailwindCSS
- **Backend**: SvelteKit API routes
- **Database**: PostgreSQL with pgvector extension and Drizzle ORM
- **Email**: Nodemailer for transactional emails
- **AI**: Vercel AI SDK with Google Gemini 2.0 Flash
- **RAG**: Vector embeddings with similarity search
- **Security**: bcryptjs, crypto, nanoid

## 📦 Installation & Setup

### Prerequisites
- Node.js 18+ 
- PostgreSQL 13+ (or Docker)
- npm or yarn

### Fresh Clone Validation Commands

For a complete fresh setup from scratch, follow these commands in order:

```bash
# 1. Clone the repository
git clone <repository-url>
cd auth-app

# 2. Install dependencies
npm install

# 3. Start PostgreSQL database
npm run db:start

# 4. Copy environment template
cp env.example .env

# 5. Edit .env file with your database credentials
# (See Environment Configuration section below)

# 6. Push database schema
npm run db:push

# 7. Create admin user
npm run setup

# 8. Start development server
npm run dev
```

### Fresh-Clone Validation (pnpm)

Use this when validating a clean checkout with Docker-backed services and pnpm tooling.

```bash
# 1) Clone
git clone <repository-url>
cd auth-app

# 2) Environment
cp env.example .env
# Edit .env and set at minimum:
# - POSTGRES_* (only if you are not using the docker defaults)
# - GOOGLE_GENERATIVE_AI_API_KEY (Gemini)
# - EMBEDDING_API_URL (http://localhost:8000 if running embed-api locally)

# 3) Start backing services (pgvector DB + embedding API)
docker compose up -d
# - Postgres image: pgvector/pgvector:pg15
# - Embedding API: http://localhost:8000/health

# 4) Install deps and migrate DB
pnpm install
pnpm db:migrate
# (optional) seed or bootstrap admin
pnpm db:seed || npm run setup

# 5) Run dev and verify
pnpm dev
# App: http://localhost:5173
# Health: http://localhost:5173/healthz
# Embeddings service health: http://localhost:8000/health
```

The application will be available at `http://localhost:5173`

### Database Setup

#### Option A: Using Docker (Recommended)
```bash
# Start PostgreSQL with Docker
npm run db:start

# The database will be available at:
# Host: localhost
# Port: 5433
# Database: auth_app
# User: postgres
# Password: 12345678
```

#### Option B: Manual PostgreSQL Setup
1. Install PostgreSQL 13+ on your system
2. Create a database named `auth_app`
3. Note your PostgreSQL credentials

### Environment Configuration

Create a `.env` file in the root directory:

```bash
cp env.example .env
```

Edit `.env` with your database credentials:
```env
# Database Configuration (REQUIRED)
POSTGRES_HOST=localhost
POSTGRES_PORT=5433
POSTGRES_DB=auth_app
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password_here

# Authentication Configuration (REQUIRED)
SESSION_SECRET=your_random_session_secret_minimum_32_characters

# Application Configuration
NODE_ENV=development
APP_URL=http://localhost:5173
```

### Database Management

#### Using Drizzle Studio (Recommended)
```bash
# Open Drizzle Studio for database management
npm run db:studio
```

Drizzle Studio will open at `http://localhost:4983` where you can:
- View and edit database tables
- Run SQL queries
- Manage data visually
- Monitor database schema

#### Database Commands
```bash
# Generate migration files
npm run db:generate

# Apply migrations to database
npm run db:migrate

# Push schema directly (for development)
npm run db:push

# Start database
npm run db:start

# Stop database
npm run db:stop
```

### Admin User Setup

```bash
# Run the setup script to create admin user
npm run setup
```

This will create an admin user with:
- **Email**: `admin@auth-app.com`
- **Password**: `admin123`

## 🔧 Configuration

### Environment Variables

Create a `.env` file with the following variables:

```env
# Database Configuration (REQUIRED)
POSTGRES_HOST=localhost
POSTGRES_PORT=5433
POSTGRES_DB=auth_app
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password

# Authentication Configuration (REQUIRED)
SESSION_SECRET=your_random_session_secret_minimum_32_characters

# Application Configuration
NODE_ENV=development
APP_URL=http://localhost:5173

# Email Configuration (OPTIONAL)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=your_email@gmail.com

# OAuth Configuration (OPTIONAL)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret

# AI Chat Configuration (OPTIONAL)
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here
```

### Email Configuration (Optional)

For production email functionality, configure SMTP settings:

1. **Gmail Setup**:
   - Enable 2-factor authentication
   - Generate an App Password
   - Use the App Password in `SMTP_PASS`

2. **Other SMTP Providers**:
   - Update `SMTP_HOST`, `SMTP_PORT` accordingly
   - Use appropriate authentication credentials

### OAuth Configuration (Optional)

For social login functionality, configure OAuth providers:

1. **Quick Setup**:
   ```bash
   node setup-oauth.js
   ```
   Follow the prompts to configure Google and/or GitHub OAuth.

2. **Manual Setup**:
   - **Google OAuth**: Get credentials from [Google Console](https://console.developers.google.com/)
   - **GitHub OAuth**: Get credentials from [GitHub Settings](https://github.com/settings/applications/new)
   - Add credentials to `.env` file:
     ```env
     GOOGLE_CLIENT_ID=your_google_client_id
     GOOGLE_CLIENT_SECRET=your_google_client_secret
     GITHUB_CLIENT_ID=your_github_client_id
     GITHUB_CLIENT_SECRET=your_github_client_secret
     ```

3. **OAuth Features**:
   - Users can sign in with Google/GitHub accounts
   - Automatic email verification for OAuth users
   - Profile pictures and names imported from OAuth providers
   - OAuth users get "user" role by default (can be promoted to admin)

### AI Chat Configuration (Optional)

For AI chat functionality, configure Gemini API:

1. **Get API Key**:
   ```bash
   # Run the interactive setup script
   node setup-gemini-api.js
   ```

2. **Manual Setup**:
   - Go to https://makersuite.google.com/app/apikey
   - Sign in with Google account
   - Click "Create API Key"
   - Copy the generated key
   - Add to `.env` file:
     ```
     GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here
     ```

3. **Test AI Chat**:
   - Restart development server: `npm run dev`
   - Login to your account
   - Navigate to `/chat`
   - Start chatting with AI

## 📊 Database Schema

The application uses the following database tables:

- **users** - User accounts and profiles
- **sessions** - User session management
- **accounts** - OAuth provider accounts
- **verificationTokens** - Email verification tokens
- **emailVerificationTokens** - Email verification workflow
- **passwordResetTokens** - Password reset workflow
- **conversations** - AI chat conversations
- **messages** - AI chat messages
- **documents** - Uploaded document files
- **chunks** - Document text chunks for processing
- **embeddings** - Vector embeddings for similarity search

See `src/lib/schema.ts` for complete schema definition.

## 🎯 Usage

### User Registration
1. Navigate to `/auth`
2. Click "Sign up"
3. Fill in registration form
4. Check console for verification link (development)
5. Click verification link to activate account

### Admin Access
1. Login with admin credentials: `admin@auth-app.com` / `admin123`
2. Navigate to `/admin` for user management
3. Use admin controls to manage users

### AI Chat Interface
1. Login to your account
2. Navigate to `/chat` from the dashboard
3. **Upload Documents**: Click the file upload button to upload .txt files
4. **Ask Questions**: Ask AI questions about your uploaded documents
5. **RAG Responses**: AI will search through your documents to provide relevant answers
6. **Edit Messages**: Hover over your messages to see edit button
7. **Resend Messages**: Edit and save to get new AI responses
8. **Conversation Management**: Conversations are automatically saved
9. Use Enter to send, Shift+Enter for new lines

### API Endpoints

#### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout

#### Admin (Protected)
- `POST /api/admin/users` - User management actions
  - `{ action: 'delete', userId: '...' }` - Delete user
  - `{ action: 'changeRole', userId: '...', newRole: 'admin' }` - Change role

#### Email Verification
- `GET /verify-email?token=...` - Verify email address
- `GET /reset-password?token=...` - Reset password

#### AI Chat (Protected)
- `POST /api/chat` - Send message to AI assistant
- `GET /api/conversations` - Get user conversations
- `GET /api/conversations/[id]/messages` - Get conversation messages
- `PUT /api/conversations/[id]/messages/[messageId]` - Update message
- `DELETE /api/conversations/[id]/messages/[messageId]` - Delete message

#### Document Management (Protected)
- `POST /api/documents/upload` - Upload document files
- `GET /api/documents` - Get user's documents
- `GET /api/documents/[id]` - Get specific document
- `DELETE /api/documents/[id]` - Delete document
- `GET /api/documents/search` - Search documents

## 🔒 Security Features

### Authentication Security
- **No JWT Storage** - Uses secure database sessions
- **Password Hashing** - bcryptjs with salt rounds
- **Session Expiration** - Automatic session timeout
- **CSRF Protection** - Built-in SvelteKit protection

### Authorization Security
- **Server-side Role Checks** - All admin routes protected
- **Database Verification** - Roles verified against database
- **Self-modification Prevention** - Admins cannot modify themselves
- **Confirmation Dialogs** - Destructive actions require confirmation

### Data Security
- **Type-safe Queries** - Drizzle ORM prevents SQL injection
- **Sensitive Data Exclusion** - Passwords never returned in queries
- **Input Validation** - Server-side validation for all inputs
- **Error Handling** - Secure error messages without data leakage

## 🧪 Testing

### Manual Testing Checklist

#### Authentication Flow
- [ ] User registration with email verification
- [ ] User login with correct credentials
- [ ] User logout and session cleanup
- [ ] Password reset workflow
- [ ] Invalid credential handling

#### Authorization Testing
- [ ] Admin dashboard access (admin users)
- [ ] Admin dashboard redirect (regular users)
- [ ] User deletion functionality
- [ ] Role change functionality
- [ ] Self-modification prevention

#### AI Chat Testing
- [ ] Chat interface loads for authenticated users
- [ ] AI responses are generated correctly
- [ ] Message editing functionality works
- [ ] Message resending generates new responses
- [ ] Conversation history is preserved
- [ ] Unauthenticated users are redirected

#### Security Testing
- [ ] Session expiration handling
- [ ] CSRF protection
- [ ] SQL injection prevention
- [ ] XSS protection
- [ ] Secure password storage

## 🚀 Deployment

### Production Setup

1. **Environment Configuration**:
   ```bash
   NODE_ENV=production
   POSTGRES_HOST=your_production_db_host
   POSTGRES_PASSWORD=your_secure_password
   SMTP_HOST=your_smtp_host
   SMTP_USER=your_smtp_user
   SMTP_PASS=your_smtp_password
   GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key
   ```

2. **Database Migration**:
   ```bash
   npm run db:migrate
   ```

3. **Build Application**:
   ```bash
   npm run build
   ```

4. **Start Production Server**:
   ```bash
   npm run preview
   ```

### Docker Deployment

```bash
# Build and start with Docker Compose
docker-compose -f docker-compose.prod.yml up -d
```

## 📁 Project Structure

```
auth-app/
├── src/
│   ├── lib/
│   │   ├── db.ts              # Database connection
│   │   ├── schema.ts          # Database schema
│   │   ├── auth.ts            # Authentication utilities
│   │   ├── emailService.js    # Email functionality
│   │   └── token-utils.ts     # Token utilities
│   ├── routes/
│   │   ├── auth/              # Authentication pages
│   │   ├── admin/             # Admin dashboard
│   │   ├── dashboard/         # User dashboard
│   │   ├── profile/           # Profile management
│   │   ├── verify-email/      # Email verification
│   │   ├── reset-password/    # Password reset
│   │   ├── chat/              # AI Chat interface
│   │   └── api/               # API endpoints
│   └── app.html               # Main HTML template
├── drizzle/                   # Database migrations
├── static/                    # Static assets
├── env.example                # Environment template
├── docker-compose.yml         # Docker configuration
├── drizzle.config.json        # Drizzle configuration
└── package.json               # Dependencies
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch only (no direct commits to `main`):
   - `git checkout -b feature/<short-name>` (lowercase, digits and dashes)
3. Commit using Conventional Commits (`feat:`, `fix:`, `docs:` ...)
4. Push to your branch: `git push origin feature/<short-name>`
5. Open a Pull Request to `main` and request peer review
6. CI must be green (lint, type-check, build) before merge

### Commit Convention

This project follows [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` - New features
- `fix:` - Bug fixes
- `docs:` - Documentation changes
- `style:` - Code style changes
- `refactor:` - Code refactoring
- `test:` - Adding tests
- `chore:` - Maintenance tasks

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔧 Troubleshooting

### Common Issues

#### Database Connection Issues
```bash
# Check if PostgreSQL is running
npm run db:start

# Verify database connection
npm run db:studio
```

#### Email Configuration Issues
```bash
# Test email configuration
npm run test:gmail-smtp

# Run email setup script
node setup-email.js
```

#### AI Chat Issues
```bash
# Verify Gemini API key
node setup-gemini-api.js

# Check environment variables
echo $GOOGLE_GENERATIVE_AI_API_KEY
```

### Development Commands

```bash
# Start development server
npm run dev

# Run type checking
npm run type-check

# Run linting
npm run lint

# Fix linting issues
npm run lint:fix

# Check for errors
npm run check
```

## 🆘 Support

For support and questions:

1. Check the [Issues](https://github.com/your-repo/issues) page
2. Create a new issue with detailed description
3. Include error logs and environment details

## 🎉 Acknowledgments

- [SvelteKit](https://kit.svelte.dev/) - The web framework
- [Drizzle ORM](https://orm.drizzle.team/) - Type-safe database queries
- [TailwindCSS](https://tailwindcss.com/) - Utility-first CSS framework
- [PostgreSQL](https://www.postgresql.org/) - The database
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js) - Password hashing
- [Vercel AI SDK](https://sdk.vercel.ai/) - AI integration
- [Google Gemini](https://ai.google.dev/) - AI model