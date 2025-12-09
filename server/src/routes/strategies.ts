import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// 전략 목록 조회
router.get('/:campaignId', async (req, res) => {
  try {
    const strategies = await prisma.strategy.findMany({
      where: { campaignId: req.params.campaignId },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
    res.json(strategies);
  } catch (error) {
    res.status(500).json({ error: '전략 목록 조회 실패' });
  }
});

// 전략 상세 조회
router.get('/detail/:id', async (req, res) => {
  try {
    const strategy = await prisma.strategy.findUnique({
      where: { id: req.params.id },
    });
    res.json(strategy);
  } catch (error) {
    res.status(500).json({ error: '전략 조회 실패' });
  }
});

// 전략 생성
router.post('/', async (req, res) => {
  try {
    const strategy = await prisma.strategy.create({
      data: req.body,
    });
    res.json(strategy);
  } catch (error) {
    res.status(500).json({ error: '전략 생성 실패' });
  }
});

// 전략 수정
router.put('/:id', async (req, res) => {
  try {
    const strategy = await prisma.strategy.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(strategy);
  } catch (error) {
    res.status(500).json({ error: '전략 수정 실패' });
  }
});

// 전략 삭제
router.delete('/:id', async (req, res) => {
  try {
    await prisma.strategy.delete({
      where: { id: req.params.id },
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '전략 삭제 실패' });
  }
});

// 마일스톤 목록 조회
router.get('/milestones/:campaignId', async (req, res) => {
  try {
    const milestones = await prisma.milestone.findMany({
      where: { campaignId: req.params.campaignId },
      orderBy: { dueDate: 'asc' },
    });
    res.json(milestones);
  } catch (error) {
    res.status(500).json({ error: '마일스톤 목록 조회 실패' });
  }
});

// 마일스톤 생성
router.post('/milestones', async (req, res) => {
  try {
    const milestone = await prisma.milestone.create({
      data: req.body,
    });
    res.json(milestone);
  } catch (error) {
    res.status(500).json({ error: '마일스톤 생성 실패' });
  }
});

// 마일스톤 수정
router.put('/milestones/:id', async (req, res) => {
  try {
    const milestone = await prisma.milestone.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(milestone);
  } catch (error) {
    res.status(500).json({ error: '마일스톤 수정 실패' });
  }
});

// 마일스톤 삭제
router.delete('/milestones/:id', async (req, res) => {
  try {
    await prisma.milestone.delete({
      where: { id: req.params.id },
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '마일스톤 삭제 실패' });
  }
});

export default router;

