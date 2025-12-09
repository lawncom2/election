import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { z } from 'zod';

const router = Router();

const budgetSchema = z.object({
  campaignId: z.string(),
  category: z.string().min(1, '카테고리는 필수입니다'),
  item: z.string().min(1, '항목명은 필수입니다'),
  planned: z.number().positive('계획 금액은 양수여야 합니다'),
  spent: z.number().min(0).optional(),
  description: z.string().optional(),
  date: z.string().transform(str => new Date(str)).optional(),
});

// 예산 목록 조회
router.get('/', async (req, res) => {
  try {
    const { campaignId } = req.query;
    const where = campaignId ? { campaignId: campaignId as string } : {};
    
    const budgets = await prisma.budget.findMany({
      where,
      orderBy: [{ category: 'asc' }, { createdAt: 'desc' }],
      include: { campaign: { select: { name: true } } },
    });
    res.json(budgets);
  } catch (error) {
    res.status(500).json({ error: '예산 목록을 불러오는데 실패했습니다.' });
  }
});

// 예산 요약 통계 (/:id 보다 먼저 정의해야 함)
router.get('/summary/:campaignId', async (req, res) => {
  try {
    const budgets = await prisma.budget.findMany({
      where: { campaignId: req.params.campaignId },
    });

    const byCategory = budgets.reduce((acc, budget) => {
      if (!acc[budget.category]) {
        acc[budget.category] = { planned: 0, spent: 0 };
      }
      acc[budget.category].planned += budget.planned;
      acc[budget.category].spent += budget.spent;
      return acc;
    }, {} as Record<string, { planned: number; spent: number }>);

    const totalPlanned = budgets.reduce((sum, b) => sum + b.planned, 0);
    const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);

    res.json({
      totalPlanned,
      totalSpent,
      remaining: totalPlanned - totalSpent,
      utilizationRate: totalPlanned > 0 
        ? Math.round((totalSpent / totalPlanned) * 1000) / 10 
        : 0,
      byCategory: Object.entries(byCategory).map(([category, data]) => ({
        category,
        planned: data.planned,
        spent: data.spent,
        remaining: data.planned - data.spent,
        utilizationRate: data.planned > 0 
          ? Math.round((data.spent / data.planned) * 1000) / 10 
          : 0,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: '예산 요약을 불러오는데 실패했습니다.' });
  }
});

// 특정 예산 항목 조회
router.get('/:id', async (req, res) => {
  try {
    const budget = await prisma.budget.findUnique({
      where: { id: req.params.id },
      include: { campaign: true },
    });
    if (!budget) {
      return res.status(404).json({ error: '예산 항목을 찾을 수 없습니다.' });
    }
    res.json(budget);
  } catch (error) {
    res.status(500).json({ error: '예산 항목을 불러오는데 실패했습니다.' });
  }
});

// 예산 생성
router.post('/', async (req, res) => {
  try {
    const data = budgetSchema.parse(req.body);
    const budget = await prisma.budget.create({ data });
    res.status(201).json(budget);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '예산 생성에 실패했습니다.' });
  }
});

// 예산 수정
router.put('/:id', async (req, res) => {
  try {
    const data = budgetSchema.partial().parse(req.body);
    const budget = await prisma.budget.update({
      where: { id: req.params.id },
      data,
    });
    res.json(budget);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '예산 수정에 실패했습니다.' });
  }
});

// 예산 삭제
router.delete('/:id', async (req, res) => {
  try {
    await prisma.budget.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: '예산 삭제에 실패했습니다.' });
  }
});

export default router;

