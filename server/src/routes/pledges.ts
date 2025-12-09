import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { z } from 'zod';

const router = Router();

const pledgeSchema = z.object({
  campaignId: z.string(),
  title: z.string().min(1, '공약 제목은 필수입니다'),
  category: z.string().min(1, '분야는 필수입니다'),
  summary: z.string().min(1, '요약은 필수입니다'),
  details: z.string().optional(),
  targetGroup: z.string().optional(),
  priority: z.number().int().min(0).optional(),
  status: z.enum(['draft', 'published']).optional(),
});

// 공약 목록 조회
router.get('/', async (req, res) => {
  try {
    const { campaignId, category, status } = req.query;
    const where: any = {};
    if (campaignId) where.campaignId = campaignId;
    if (category) where.category = category;
    if (status) where.status = status;
    
    const pledges = await prisma.pledge.findMany({
      where,
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
      include: { campaign: { select: { name: true } } },
    });
    res.json(pledges);
  } catch (error) {
    res.status(500).json({ error: '공약 목록을 불러오는데 실패했습니다.' });
  }
});

// 공약 카테고리 목록 (/:id 보다 먼저 정의해야 함)
router.get('/categories/list', async (req, res) => {
  res.json([
    { id: 'economy', name: '경제/일자리' },
    { id: 'welfare', name: '복지/보건' },
    { id: 'education', name: '교육' },
    { id: 'environment', name: '환경' },
    { id: 'culture', name: '문화/관광' },
    { id: 'safety', name: '안전/치안' },
    { id: 'transport', name: '교통' },
    { id: 'housing', name: '주거/도시계획' },
    { id: 'administration', name: '행정/혁신' },
    { id: 'other', name: '기타' },
  ]);
});

// 카테고리별 공약 통계 (/:id 보다 먼저 정의해야 함)
router.get('/stats/:campaignId', async (req, res) => {
  try {
    const pledges = await prisma.pledge.findMany({
      where: { campaignId: req.params.campaignId },
    });

    const byCategory = pledges.reduce((acc, pledge) => {
      acc[pledge.category] = (acc[pledge.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byStatus = pledges.reduce((acc, pledge) => {
      acc[pledge.status] = (acc[pledge.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    res.json({
      total: pledges.length,
      byCategory: Object.entries(byCategory).map(([category, count]) => ({
        category,
        count,
      })),
      byStatus: Object.entries(byStatus).map(([status, count]) => ({
        status,
        count,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: '통계를 불러오는데 실패했습니다.' });
  }
});

// 특정 공약 조회
router.get('/:id', async (req, res) => {
  try {
    const pledge = await prisma.pledge.findUnique({
      where: { id: req.params.id },
      include: { campaign: true },
    });
    if (!pledge) {
      return res.status(404).json({ error: '공약을 찾을 수 없습니다.' });
    }
    res.json(pledge);
  } catch (error) {
    res.status(500).json({ error: '공약을 불러오는데 실패했습니다.' });
  }
});

// 공약 생성
router.post('/', async (req, res) => {
  try {
    const data = pledgeSchema.parse(req.body);
    const pledge = await prisma.pledge.create({ data });
    res.status(201).json(pledge);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '공약 생성에 실패했습니다.' });
  }
});

// 공약 수정
router.put('/:id', async (req, res) => {
  try {
    const data = pledgeSchema.partial().parse(req.body);
    const pledge = await prisma.pledge.update({
      where: { id: req.params.id },
      data,
    });
    res.json(pledge);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '공약 수정에 실패했습니다.' });
  }
});

// 공약 삭제
router.delete('/:id', async (req, res) => {
  try {
    await prisma.pledge.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: '공약 삭제에 실패했습니다.' });
  }
});

export default router;

