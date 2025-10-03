# Authentication Application

A full-stack authentication application built with SvelteKit, PostgreSQL, and Drizzle ORM. Features secure user registration, login, email verification, password reset, profile management, and an admin dashboard with role-based access control.

## 🚀 Features

### Core Authentication
- **User Registration** with email verification
- **Secure Login/Logout** with session management
- **Password Reset** via email with secure tokens
- **Email Verification** with expiring tokens
- **Profile Management** with update capabilities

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
- **Database**: PostgreSQL with Drizzle ORM
- **Email**: Nodemailer for transactional emails
- **Security**: bcryptjs, crypto, nanoid

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- PostgreSQL 13+
- npm or yarn

### 1. Clone the Repository
```bash
git clone <repository-url>
cd auth-app
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Database Setup

#### Option A: Using Docker (Recommended)
```bash
# Start PostgreSQL with Docker
docker-compose up -d

# The database will be available at:
# Host: localhost
# Port: 5432
# Database: auth_app
# User: postgres
# Password: password
```

#### Option B: Manual PostgreSQL Setup
1. Install PostgreSQL 13+ on your system
2. Create a database named `auth_app`
3. Note your PostgreSQL credentials

### 4. Environment Configuration
Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` with your database credentials:
```env
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=auth_app
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password_here
```

### 5. Database Migration
```bash
# Generate migration files
npm run db:generate

# Apply migrations to database
npm run db:migrate

# Or push schema directly
npm run db:push
```

### 6. Create Admin User
```bash
# Run the setup script to create admin user
node configure-postgresql.js
```

This will create an admin user with:
- **Email**: `admin@example.com`
- **Password**: `admin123`

### 7. Start Development Server
```bash
npm run dev
```

The application will be available at `http://localhost:5173`

## 🔧 Configuration

### Environment Variables

Create a `.env` file with the following variables:

```env
# Database Configuration
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=auth_app
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password

# Email Configuration (Optional - for production)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=your_email@gmail.com

# Application Configuration
NODE_ENV=development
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

## 📊 Database Schema

The application uses the following database tables:

- **users** - User accounts and profiles
- **sessions** - User session management
- **accounts** - OAuth provider accounts
- **verificationTokens** - Email verification tokens
- **emailVerificationTokens** - Email verification workflow
- **passwordResetTokens** - Password reset workflow

See `database-schema.sql` for complete schema definition.

## 🎯 Usage

### User Registration
1. Navigate to `/auth`
2. Click "Sign up"
3. Fill in registration form
4. Check console for verification link (development)
5. Click verification link to activate account

### Admin Access
1. Login with admin credentials: `admin@example.com` / `admin123`
2. Navigate to `/admin` for user management
3. Use admin controls to manage users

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
│   │   ├── email.ts           # Email functionality
│   │   └── token-utils.ts     # Token utilities
│   ├── routes/
│   │   ├── auth/              # Authentication pages
│   │   ├── admin/             # Admin dashboard
│   │   ├── dashboard/         # User dashboard
│   │   ├── profile/           # Profile management
│   │   ├── verify-email/      # Email verification
│   │   ├── reset-password/    # Password reset
│   │   └── api/               # API endpoints
│   └── app.html               # Main HTML template
├── drizzle/                   # Database migrations
├── static/                    # Static assets
├── .env.example               # Environment template
├── docker-compose.yml         # Docker configuration
├── drizzle.config.json        # Drizzle configuration
└── package.json               # Dependencies
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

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