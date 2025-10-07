#!/usr/bin/env node

/**
 * PostgreSQL Configuration Helper
 * This script helps configure PostgreSQL for the auth application
 */

import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';

console.log('🐘 PostgreSQL Configuration Helper');
console.log('==================================\n');

// Common PostgreSQL configurations to try
const configs = [
  {
    name: 'Password: 12345678',
    host: 'localhost',
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: '12345678'
  },
  {
    name: 'Password: password',
    host: 'localhost',
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: 'password'
  },
  {
    name: 'Password: postgres',
    host: 'localhost',
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: 'postgres'
  },
  {
    name: 'Password: admin',
    host: 'localhost',
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: 'admin'
  },
  {
    name: 'Password: Password123',
    host: 'localhost',
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: 'Password123'
  },
  {
    name: 'Empty password',
    host: 'localhost',
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: ''
  },
  {
    name: 'Password: root',
    host: 'localhost',
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: 'root'
  }
];

async function testConnection(config) {
  const pool = new Pool(config);
  
  try {
    const client = await pool.connect();
    console.log(`✅ ${config.name}: Connection successful!`);
    
    // Test query
    const result = await client.query('SELECT version()');
    console.log(`   PostgreSQL Version: ${result.rows[0].version.split(' ')[0]}`);
    
    client.release();
    return config;
  } catch (error) {
    console.log(`❌ ${config.name}: ${error.message}`);
    return null;
  } finally {
    await pool.end();
  }
}

async function setupDatabase(workingConfig) {
  const pool = new Pool(workingConfig);
  
  try {
    const client = await pool.connect();
    
    // Create database if it doesn't exist
    const dbName = 'auth_app';
    console.log(`\n📝 Creating database: ${dbName}`);
    
    const result = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );
    
    if (result.rows.length === 0) {
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`✅ Database '${dbName}' created successfully!`);
    } else {
      console.log(`✅ Database '${dbName}' already exists`);
    }
    
    client.release();
    return true;
  } catch (error) {
    console.error('❌ Database creation failed:', error.message);
    return false;
  } finally {
    await pool.end();
  }
}

async function createTables(workingConfig) {
  const config = {
    ...workingConfig,
    database: 'auth_app'
  };
  
  const pool = new Pool(config);
  
  try {
    const client = await pool.connect();
    
    console.log('\n📋 Creating database tables...');
    
    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password TEXT,
        "emailVerified" TIMESTAMP,
        name TEXT,
        image TEXT,
        role TEXT NOT NULL DEFAULT 'user',
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      )
    `);
    console.log('   ✅ users table created');
    
    // Accounts table
    await client.query(`
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        provider TEXT NOT NULL,
        "providerAccountId" TEXT NOT NULL,
        refresh_token TEXT,
        access_token TEXT,
        expires_at TIMESTAMP,
        token_type TEXT,
        scope TEXT,
        id_token TEXT,
        session_state TEXT
      )
    `);
    console.log('   ✅ accounts table created');
    
    // Sessions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        "sessionToken" TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires TIMESTAMP NOT NULL
      )
    `);
    console.log('   ✅ sessions table created');
    
    // Verification tokens table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "verificationTokens" (
        identifier TEXT NOT NULL,
        token TEXT NOT NULL UNIQUE,
        expires TIMESTAMP NOT NULL
      )
    `);
    console.log('   ✅ verificationTokens table created');
    
    // Email verification tokens table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "emailVerificationTokens" (
        id TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token TEXT NOT NULL UNIQUE,
        expires TIMESTAMP NOT NULL,
        "createdAt" TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('   ✅ emailVerificationTokens table created');
    
    // Password reset tokens table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "passwordResetTokens" (
        id TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token TEXT NOT NULL UNIQUE,
        expires TIMESTAMP NOT NULL,
        "createdAt" TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('   ✅ passwordResetTokens table created');
    
    client.release();
    console.log('✅ All tables created successfully!');
    return true;
  } catch (error) {
    console.error('❌ Table creation failed:', error.message);
    return false;
  } finally {
    await pool.end();
  }
}

async function createAdminUser(workingConfig) {
  const config = {
    ...workingConfig,
    database: 'auth_app'
  };
  
  const pool = new Pool(config);
  
  try {
    const client = await pool.connect();
    
    // Check if admin user exists
    const result = await client.query(
      'SELECT id FROM users WHERE role = $1',
      ['admin']
    );
    
    if (result.rows.length === 0) {
      console.log('\n👑 Creating admin user...');
      
      const adminId = nanoid();
      const adminEmail = 'admin@example.com';
      const adminPassword = 'admin123';
      const hashedPassword = bcrypt.hashSync(adminPassword, 12);
      
      await client.query(
        `INSERT INTO users (id, email, password, name, role, "emailVerified", created_at, updated_at) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          adminId,
          adminEmail,
          hashedPassword,
          'Admin User',
          'admin',
          new Date(),
          new Date(),
          new Date()
        ]
      );
      
      console.log('✅ Admin user created:');
      console.log(`   Email: ${adminEmail}`);
      console.log(`   Password: ${adminPassword}`);
      console.log(`   Role: admin`);
    } else {
      console.log('\n✅ Admin user already exists');
    }
    
    client.release();
    return true;
  } catch (error) {
    console.error('❌ Admin user creation failed:', error.message);
    return false;
  } finally {
    await pool.end();
  }
}

async function main() {
  console.log('🔍 Testing PostgreSQL connections...\n');
  
  let workingConfig = null;
  
  // Test each configuration
  for (const config of configs) {
    const result = await testConnection(config);
    if (result) {
      workingConfig = result;
      break;
    }
  }
  
  if (!workingConfig) {
    console.log('\n❌ No working PostgreSQL configuration found!');
    console.log('\n🔧 Manual Setup Required:');
    console.log('   1. Use Drizzle Studio or psql command line');
    console.log('   2. Connect to PostgreSQL server');
    console.log('   3. Set password for postgres user');
    console.log('   4. Run this script again');
    console.log('\n💡 Common passwords to try:');
    console.log('   - postgres');
    console.log('   - admin');
    console.log('   - password');
    console.log('   - (empty password)');
    return;
  }
  
  console.log(`\n🎉 Using configuration: ${workingConfig.name}`);
  
  // Setup database
  const dbCreated = await setupDatabase(workingConfig);
  if (!dbCreated) {
    console.log('\n❌ Database setup failed');
    return;
  }
  
  // Create tables
  const tablesCreated = await createTables(workingConfig);
  if (!tablesCreated) {
    console.log('\n❌ Table creation failed');
    return;
  }
  
  // Create admin user
  const adminCreated = await createAdminUser(workingConfig);
  if (!adminCreated) {
    console.log('\n❌ Admin user creation failed');
    return;
  }
  
  console.log('\n🎉 PostgreSQL setup completed successfully!');
  console.log('\n📋 Configuration for your application:');
  console.log(`   POSTGRES_HOST=${workingConfig.host}`);
  console.log(`   POSTGRES_PORT=${workingConfig.port}`);
  console.log(`   POSTGRES_DB=auth_app`);
  console.log(`   POSTGRES_USER=${workingConfig.user}`);
  console.log(`   POSTGRES_PASSWORD=${workingConfig.password}`);
  console.log('\n📝 Create a .env file with these values');
  console.log('\n🚀 Next steps:');
  console.log('   1. Update your application to use PostgreSQL');
  console.log('   2. Start the development server: npm run dev');
  console.log('   3. Login with admin credentials:');
  console.log('      Email: admin@example.com');
  console.log('      Password: admin123');
}

main().catch(console.error);
