import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { z } from 'zod';

const router = Router();

const pollSchema = z.object({
  campaignId: z.string(),
  pollDate: z.string().transform(str => new Date(str)),
  source: z.string().min(1, '조사기관은 필수입니다'),
  supportRate: z.number().min(0).max(100),
  competitor1Name: z.string().optional(),
  competitor1Rate: z.number().min(0).max(100).optional(),
  competitor2Name: z.string().optional(),
  competitor2Rate: z.number().min(0).max(100).optional(),
  undecided: z.number().min(0).max(100).optional(),
  sampleSize: z.number().int().positive().optional(),
  marginError: z.number().positive().optional(),
  notes: z.string().optional(),
});

// 여론조사 목록 조회
router.get('/', async (req, res) => {
  try {
    const { campaignId } = req.query;
    const where = campaignId ? { campaignId: campaignId as string } : {};
    
    const polls = await prisma.pollResult.findMany({
      where,
      orderBy: { pollDate: 'desc' },
      include: { campaign: { select: { name: true } } },
    });
    res.json(polls);
  } catch (error) {
    res.status(500).json({ error: '여론조사 목록을 불러오는데 실패했습니다.' });
  }
});

// 여론조사 추이 분석 (/:id 보다 먼저 정의해야 함)
router.get('/trend/:campaignId', async (req, res) => {
  try {
    const polls = await prisma.pollResult.findMany({
      where: { campaignId: req.params.campaignId },
      orderBy: { pollDate: 'asc' },
    });

    if (polls.length === 0) {
      return res.json({
        trend: [],
        analysis: {
          latestRate: null,
          change: null,
          direction: 'stable',
        },
      });
    }

    const trend = polls.map(poll => ({
      date: poll.pollDate,
      supportRate: poll.supportRate,
      competitor1: poll.competitor1Rate,
      competitor2: poll.competitor2Rate,
      undecided: poll.undecided,
    }));

    const latestRate = polls[polls.length - 1].supportRate;
    const previousRate = polls.length > 1 ? polls[polls.length - 2].supportRate : latestRate;
    const change = latestRate - previousRate;

    res.json({
      trend,
      analysis: {
        latestRate,
        change: Math.round(change * 10) / 10,
        direction: change > 0.5 ? 'up' : change < -0.5 ? 'down' : 'stable',
        avgRate: Math.round((polls.reduce((sum, p) => sum + p.supportRate, 0) / polls.length) * 10) / 10,
        maxRate: Math.max(...polls.map(p => p.supportRate)),
        minRate: Math.min(...polls.map(p => p.supportRate)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: '추이 분석에 실패했습니다.' });
  }
});

// 특정 여론조사 조회
router.get('/:id', async (req, res) => {
  try {
    const poll = await prisma.pollResult.findUnique({
      where: { id: req.params.id },
      include: { campaign: true },
    });
    if (!poll) {
      return res.status(404).json({ error: '여론조사를 찾을 수 없습니다.' });
    }
    res.json(poll);
  } catch (error) {
    res.status(500).json({ error: '여론조사를 불러오는데 실패했습니다.' });
  }
});

// 여론조사 등록
router.post('/', async (req, res) => {
  try {
    const data = pollSchema.parse(req.body);
    const poll = await prisma.pollResult.create({ data });
    res.status(201).json(poll);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '여론조사 등록에 실패했습니다.' });
  }
});

// 여론조사 수정
router.put('/:id', async (req, res) => {
  try {
    const data = pollSchema.partial().parse(req.body);
    const poll = await prisma.pollResult.update({
      where: { id: req.params.id },
      data,
    });
    res.json(poll);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '여론조사 수정에 실패했습니다.' });
  }
});

// 여론조사 삭제
router.delete('/:id', async (req, res) => {
  try {
    await prisma.pollResult.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: '여론조사 삭제에 실패했습니다.' });
  }
});

export default router;

