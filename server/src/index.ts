import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import campaignRoutes from './routes/campaigns.js';
import scheduleRoutes from './routes/schedules.js';
import voterRoutes from './routes/voters.js';
import budgetRoutes from './routes/budgets.js';
import volunteerRoutes from './routes/volunteers.js';
import pledgeRoutes from './routes/pledges.js';
import pollRoutes from './routes/polls.js';
import aiRoutes from './routes/ai.js';
import dashboardRoutes from './routes/dashboard.js';
import strategyRoutes from './routes/strategies.js';
import organizationRoutes from './routes/organization.js';
import contentRoutes from './routes/contents.js';
import complianceRoutes from './routes/compliance.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/campaigns', campaignRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/voters', voterRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/pledges', pledgeRoutes);
app.use('/api/polls', pollRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/strategies', strategyRoutes);
app.use('/api/organization', organizationRoutes);
app.use('/api/contents', contentRoutes);
app.use('/api/compliance', complianceRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: '서버 오류가 발생했습니다.' });
});

app.listen(PORT, () => {
  console.log(`🗳️  선거 캠페인 관리 서버가 포트 ${PORT}에서 실행 중입니다.`);
});

