@echo off
echo 🚀 Setting up Git repository and pushing to GitHub...

echo 📁 Initializing Git repository...
git init

echo 🔗 Adding remote origin...
git remote add origin https://github.com/Vanar-AI-Excellence-Program/Abdul_rafay_assignment.git

echo 📦 Adding all files to Git...
git add .

echo 💾 Committing changes...
git commit -m "Initial commit: Complete authentication app with Gmail SMTP integration"

echo 🚀 Pushing to GitHub...
git branch -M main
git push -u origin main

echo ✅ Successfully pushed to GitHub!
echo 🔗 Repository: https://github.com/Vanar-AI-Excellence-Program/Abdul_rafay_assignment.git

pause



