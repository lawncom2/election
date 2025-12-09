import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { z } from 'zod';

const router = Router();

const scheduleSchema = z.object({
  campaignId: z.string(),
  title: z.string().min(1, '제목은 필수입니다'),
  description: z.string().optional(),
  location: z.string().optional(),
  startTime: z.string().transform(str => new Date(str)),
  endTime: z.string().transform(str => new Date(str)).optional(),
  type: z.string(),
  status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
});

// 일정 목록 조회
router.get('/', async (req, res) => {
  try {
    const { campaignId, from, to } = req.query;
    
    const where: any = {};
    if (campaignId) where.campaignId = campaignId;
    if (from || to) {
      where.startTime = {};
      if (from) where.startTime.gte = new Date(from as string);
      if (to) where.startTime.lte = new Date(to as string);
    }

    const schedules = await prisma.schedule.findMany({
      where,
      orderBy: { startTime: 'asc' },
      include: { campaign: { select: { name: true } } },
    });
    res.json(schedules);
  } catch (error) {
    res.status(500).json({ error: '일정 목록을 불러오는데 실패했습니다.' });
  }
});

// 다가오는 일정 조회 (/:id 보다 먼저 정의해야 함)
router.get('/upcoming/:campaignId', async (req, res) => {
  try {
    const schedules = await prisma.schedule.findMany({
      where: {
        campaignId: req.params.campaignId,
        startTime: { gte: new Date() },
        status: 'scheduled',
      },
      orderBy: { startTime: 'asc' },
      take: 10,
    });
    res.json(schedules);
  } catch (error) {
    res.status(500).json({ error: '일정을 불러오는데 실패했습니다.' });
  }
});

// 특정 일정 조회
router.get('/:id', async (req, res) => {
  try {
    const schedule = await prisma.schedule.findUnique({
      where: { id: req.params.id },
      include: { campaign: true },
    });
    if (!schedule) {
      return res.status(404).json({ error: '일정을 찾을 수 없습니다.' });
    }
    res.json(schedule);
  } catch (error) {
    res.status(500).json({ error: '일정을 불러오는데 실패했습니다.' });
  }
});

// 일정 생성
router.post('/', async (req, res) => {
  try {
    const data = scheduleSchema.parse(req.body);
    const schedule = await prisma.schedule.create({ data });
    res.status(201).json(schedule);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '일정 생성에 실패했습니다.' });
  }
});

// 일정 수정
router.put('/:id', async (req, res) => {
  try {
    const data = scheduleSchema.partial().parse(req.body);
    const schedule = await prisma.schedule.update({
      where: { id: req.params.id },
      data,
    });
    res.json(schedule);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '일정 수정에 실패했습니다.' });
  }
});

// 일정 삭제
router.delete('/:id', async (req, res) => {
  try {
    await prisma.schedule.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: '일정 삭제에 실패했습니다.' });
  }
});

export default router;

