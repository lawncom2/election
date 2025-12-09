import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { z } from 'zod';

const router = Router();

const campaignSchema = z.object({
  name: z.string().min(1, '캠페인 이름은 필수입니다'),
  candidate: z.string().min(1, '후보자 이름은 필수입니다'),
  party: z.string().optional(),
  region: z.string().min(1, '지역은 필수입니다'),
  electionType: z.string().min(1, '선거 유형은 필수입니다'),
  electionDate: z.string().transform(str => new Date(str)),
  slogan: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(['preparing', 'active', 'completed']).optional(),
});

// 모든 캠페인 조회
router.get('/', async (req, res) => {
  try {
    const campaigns = await prisma.campaign.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(campaigns);
  } catch (error) {
    res.status(500).json({ error: '캠페인 목록을 불러오는데 실패했습니다.' });
  }
});

// 특정 캠페인 조회
router.get('/:id', async (req, res) => {
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { id: req.params.id },
      include: {
        schedules: { take: 5, orderBy: { startTime: 'asc' } },
        pledges: { take: 5 },
        pollResults: { take: 5, orderBy: { pollDate: 'desc' } },
      },
    });
    if (!campaign) {
      return res.status(404).json({ error: '캠페인을 찾을 수 없습니다.' });
    }
    res.json(campaign);
  } catch (error) {
    res.status(500).json({ error: '캠페인을 불러오는데 실패했습니다.' });
  }
});

// 캠페인 생성
router.post('/', async (req, res) => {
  try {
    const data = campaignSchema.parse(req.body);
    const campaign = await prisma.campaign.create({ data });
    res.status(201).json(campaign);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '캠페인 생성에 실패했습니다.' });
  }
});

// 캠페인 수정
router.put('/:id', async (req, res) => {
  try {
    const data = campaignSchema.partial().parse(req.body);
    const campaign = await prisma.campaign.update({
      where: { id: req.params.id },
      data,
    });
    res.json(campaign);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '캠페인 수정에 실패했습니다.' });
  }
});

// 캠페인 삭제
router.delete('/:id', async (req, res) => {
  try {
    await prisma.campaign.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: '캠페인 삭제에 실패했습니다.' });
  }
});

export default router;

