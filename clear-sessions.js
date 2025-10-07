// Clear all sessions script
import { db } from './src/lib/db.js';
import { sessions } from './src/lib/schema.js';

async function clearAllSessions() {
  try {
    console.log('🧹 Clearing all sessions...');
    
    // Clear all sessions from database
    const result = await db.delete(sessions);
    console.log(`✅ Cleared ${result.rowCount || 0} sessions from database`);
    
    console.log('✅ All sessions cleared successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error clearing sessions:', error);
    process.exit(1);
  }
}

clearAllSessions();
