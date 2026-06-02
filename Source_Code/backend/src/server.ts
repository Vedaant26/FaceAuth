import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import syncRoutes from './routes/sync.js';
import adminRoutes from './routes/admin.js';
import workerRoutes from './routes/worker.js';
import managementRoutes from './routes/management.js';
import { prisma } from './prismaClient.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4001);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/worker', workerRoutes);
app.use('/api/admin/management', managementRoutes);
app.use('/api', syncRoutes);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Internal server error' });
});

app.listen(port, async () => {
  try {
    await prisma.$connect();
    console.log(`Express backend running on http://localhost:${port}`);
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
});
