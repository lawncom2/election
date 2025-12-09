import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { z } from 'zod';

const router = Router();

const volunteerSchema = z.object({
  campaignId: z.string(),
  name: z.string().min(1, '이름은 필수입니다'),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  region: z.string().optional(),
  skills: z.string().optional(),
  availability: z.string().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  notes: z.string().optional(),
});

const activitySchema = z.object({
  volunteerId: z.string(),
  activity: z.string().min(1, '활동 내용은 필수입니다'),
  date: z.string().transform(str => new Date(str)),
  hours: z.number().positive('활동 시간은 양수여야 합니다'),
  location: z.string().optional(),
  notes: z.string().optional(),
});

// 자원봉사자 목록 조회
router.get('/', async (req, res) => {
  try {
    const { campaignId, status } = req.query;
    const where: any = {};
    if (campaignId) where.campaignId = campaignId;
    if (status) where.status = status;
    
    const volunteers = await prisma.volunteer.findMany({
      where,
      orderBy: { joinedAt: 'desc' },
      include: { 
        campaign: { select: { name: true } },
        activities: { take: 5, orderBy: { date: 'desc' } },
      },
    });
    res.json(volunteers);
  } catch (error) {
    res.status(500).json({ error: '자원봉사자 목록을 불러오는데 실패했습니다.' });
  }
});

// 활동 기록 추가 (/:id 보다 먼저 정의해야 함)
router.post('/activities', async (req, res) => {
  try {
    const data = activitySchema.parse(req.body);
    const activity = await prisma.volunteerActivity.create({ data });
    res.status(201).json(activity);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '활동 기록에 실패했습니다.' });
  }
});

// 자원봉사자 통계 (/:id 보다 먼저 정의해야 함)
router.get('/stats/:campaignId', async (req, res) => {
  try {
    const volunteers = await prisma.volunteer.findMany({
      where: { campaignId: req.params.campaignId },
      include: { activities: true },
    });

    const totalVolunteers = volunteers.length;
    const activeVolunteers = volunteers.filter(v => v.status === 'active').length;
    const totalHours = volunteers.reduce(
      (sum, v) => sum + v.activities.reduce((s, a) => s + a.hours, 0), 
      0
    );

    const byRegion = volunteers.reduce((acc, v) => {
      const region = v.region || '미지정';
      acc[region] = (acc[region] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    res.json({
      totalVolunteers,
      activeVolunteers,
      inactiveVolunteers: totalVolunteers - activeVolunteers,
      totalActivityHours: totalHours,
      avgHoursPerVolunteer: totalVolunteers > 0 
        ? Math.round((totalHours / totalVolunteers) * 10) / 10 
        : 0,
      byRegion: Object.entries(byRegion).map(([region, count]) => ({
        region,
        count,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: '통계를 불러오는데 실패했습니다.' });
  }
});

// 특정 자원봉사자 조회
router.get('/:id', async (req, res) => {
  try {
    const volunteer = await prisma.volunteer.findUnique({
      where: { id: req.params.id },
      include: { 
        campaign: true,
        activities: { orderBy: { date: 'desc' } },
      },
    });
    if (!volunteer) {
      return res.status(404).json({ error: '자원봉사자를 찾을 수 없습니다.' });
    }
    res.json(volunteer);
  } catch (error) {
    res.status(500).json({ error: '자원봉사자를 불러오는데 실패했습니다.' });
  }
});

// 자원봉사자 등록
router.post('/', async (req, res) => {
  try {
    const data = volunteerSchema.parse(req.body);
    const volunteer = await prisma.volunteer.create({ data });
    res.status(201).json(volunteer);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '자원봉사자 등록에 실패했습니다.' });
  }
});

// 자원봉사자 정보 수정
router.put('/:id', async (req, res) => {
  try {
    const data = volunteerSchema.partial().parse(req.body);
    const volunteer = await prisma.volunteer.update({
      where: { id: req.params.id },
      data,
    });
    res.json(volunteer);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: '자원봉사자 수정에 실패했습니다.' });
  }
});

// 자원봉사자 삭제
router.delete('/:id', async (req, res) => {
  try {
    await prisma.volunteer.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: '자원봉사자 삭제에 실패했습니다.' });
  }
});

export default router;

