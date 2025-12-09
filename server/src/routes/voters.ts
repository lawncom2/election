import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { z } from 'zod';

const router = Router();

const voterSegmentSchema = z.object({
  campaignId: z.string(),
  name: z.string().min(1, '세그먼트 이름은 필수입니다'),
  region: z.string().min(1, '지역은 필수입니다'),
  ageGroup: z.string().optional(),
  gender: z.enum(['male', 'female', 'all']).optional(),
  population: z.number().int().positive(),
  supportRate: z.number().min(0).max(100).optional(),
  keyIssues: z.string().optional(),
  notes: z.string().optional(),
});

// 유권자 세그먼트 목록 조회
router.get('/', async (req, res) => {
  try {
    const { campaignId } = req.query;
    const where = campaignId ? { campaignId: campaignId as string } : {};
    
    const segments = await prisma.voterSegment.findMany({
      where,
      orderBy: { region: 'asc' },
      include: { campaign: { select: { name: true } } },
    });
    res.json(segments);
  } catch (error) {
    res.status(500).json({ error: '유권자 데이터를 불러오는데 실패했습니다.' });
  }
});

// 지역별 유권자 통계 (/:id 보다 먼저 정의해야 함)
router.get('/stats/:campaignId', async (req, res) => {
  try {
    const segments = await prisma.voterSegment.findMany({
      where: { campaignId: req.params.campaignId },
    });

    const byRegion = segments.reduce((acc, seg) => {
      if (!acc[seg.region]) {
        acc[seg.region] = { population: 0, weightedSupport: 0 };
      }
      acc[seg.region].population += seg.population;
      if (seg.supportRate) {
        acc[seg.region].weightedSupport += seg.population * seg.supportRate;
      }
      return acc;
    }, {} as Record<string, { population: number; weightedSupport: number }>);

    const stats = Object.entries(byRegion).map(([region, data]) => ({
      region,
      population: data.population,
      avgSupportRate: data.population > 0 
        ? Math.round((data.weightedSupport / data.population) * 10) / 10 
        : null,
    }));

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: '통계를 불러오는데 실패했습니다.' });
  }
});

// 연령대별 유권자 통계 (/:id 보다 먼저 정의해야 함)
router.get('/stats/age/:campaignId', async (req, res) => {
  try {
    const segments = await prisma.voterSegment.findMany({
      where: { campaignId: req.params.campaignId },
    });

    const byAge = segments.reduce((acc, seg) => {
      const age = seg.ageGroup || '미분류';
      if (!acc[age]) {
        acc[age] = { population: 0, weightedSupport: 0 };
      }
      acc[age].population += seg.population;
      if (seg.supportRate) {
        acc[age].weightedSupport += seg.population * seg.supportRate;
      }
      return acc;
    }, {} as Record<string, { population: number; weightedSupport: number }>);

    const stats = Object.entries(byAge).map(([ageGroup, data]) => ({
      ageGroup,
      population: data.population,
      avgSupportRate: data.population > 0 
        ? Math.round((data.weightedSupport / data.population) * 10) / 10 
        : null,
    }));

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: '통계를 불러오는데 실패했습니다.' });
  }
});

// 특정 세그먼트 조회
router.get('/:id', async (req, res) => {
  try {
    const segment = await prisma.voterSegment.findUnique({
      where: { id: req.params.id },
      include: { campaign: true },
    });
    if (!segment) {
      return res.status(404).json({ error: '세그먼트를 찾을 수 없습니다.' });
    }
    res.json(segment);
  } catch (error) {
    res.status(500).json({ error: '세그먼트를 불러오는데 실패했습니다.' });
  }
});

// 세그먼트 생성
router.post('/', async (req, res) => {
  try {
    const data = voterSegmentSchema.parse(req.body);
    const segment = await prisma.voterSegment.create({ data });
    res.status(201).json(segment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '세그먼트 생성에 실패했습니다.' });
  }
});

// 세그먼트 수정
router.put('/:id', async (req, res) => {
  try {
    const data = voterSegmentSchema.partial().parse(req.body);
    const segment = await prisma.voterSegment.update({
      where: { id: req.params.id },
      data,
    });
    res.json(segment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '세그먼트 수정에 실패했습니다.' });
  }
});

// 세그먼트 삭제
router.delete('/:id', async (req, res) => {
  try {
    await prisma.voterSegment.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: '세그먼트 삭제에 실패했습니다.' });
  }
});

export default router;

