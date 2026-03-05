import express from 'express';
import dotenv from 'dotenv';
import { setupMiddleware } from '@/middleware/setup';
import { setupRoutes } from '@/routes';
import { initializeDatabase } from '@/db';
import { errorHandler } from '@/middleware/auth';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize database
initializeDatabase();

// Setup middleware
setupMiddleware(app);

// Setup routes
setupRoutes(app);

// Error handling
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`Triple Crown API running on port ${PORT}`);
});
