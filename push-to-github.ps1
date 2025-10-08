# Git Setup and Push Script
Write-Host "🚀 Setting up Git repository and pushing to GitHub..." -ForegroundColor Green

# Initialize Git repository
Write-Host "📁 Initializing Git repository..." -ForegroundColor Yellow
git init

# Add remote origin
Write-Host "🔗 Adding remote origin..." -ForegroundColor Yellow
git remote add origin https://github.com/Vanar-AI-Excellence-Program/Abdul_rafay_assignment.git

# Create .gitignore file
Write-Host "📝 Creating .gitignore file..." -ForegroundColor Yellow
@"
# Dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Database
*.db
*.sqlite
*.sqlite3

# Build outputs
build/
dist/
.svelte-kit/

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
logs/
*.log

# Runtime data
pids/
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/

# Dependency directories
jspm_packages/

# Optional npm cache directory
.npm

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# dotenv environment variables file
.env

# parcel-bundler cache (https://parceljs.org/)
.cache
.parcel-cache

# next.js build output
.next

# nuxt.js build output
.nuxt

# vuepress build output
.vuepress/dist

# Serverless directories
.serverless

# FuseBox cache
.fusebox/

# DynamoDB Local files
.dynamodb/

# TernJS port file
.tern-port
"@ | Out-File -FilePath ".gitignore" -Encoding UTF8

# Add all files
Write-Host "📦 Adding all files to Git..." -ForegroundColor Yellow
git add .

# Commit changes
Write-Host "💾 Committing changes..." -ForegroundColor Yellow
git commit -m "Initial commit: Complete authentication app with Gmail SMTP integration

- User registration and login system
- Email verification with OTP
- Password reset functionality
- Admin panel with user management
- Role-based access control (RBAC)
- Gmail SMTP integration for email delivery
- PostgreSQL database with Drizzle ORM
- SvelteKit frontend with Tailwind CSS
- Docker support for deployment
- Clean project structure with removed duplicates"

# Push to GitHub
Write-Host "🚀 Pushing to GitHub..." -ForegroundColor Yellow
git branch -M main
git push -u origin main

Write-Host "✅ Successfully pushed to GitHub!" -ForegroundColor Green
Write-Host "🔗 Repository: https://github.com/Vanar-AI-Excellence-Program/Abdul_rafay_assignment.git" -ForegroundColor Cyan



