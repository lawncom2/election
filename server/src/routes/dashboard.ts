import { Router } from 'express';
import prisma from '../lib/prisma.js';

const router = Router();

// 대시보드 전체 데이터
router.get('/:campaignId', async (req, res) => {
  try {
    const { campaignId } = req.params;
    
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      return res.status(404).json({ error: '캠페인을 찾을 수 없습니다.' });
    }

    // D-day 계산
    const today = new Date();
    const electionDate = new Date(campaign.electionDate);
    const dDay = Math.ceil((electionDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    // 최근 여론조사
    const latestPoll = await prisma.pollResult.findFirst({
      where: { campaignId },
      orderBy: { pollDate: 'desc' },
    });

    // 여론조사 추이 (최근 10개)
    const pollTrend = await prisma.pollResult.findMany({
      where: { campaignId },
      orderBy: { pollDate: 'asc' },
      take: 10,
    });

    // 일정 통계
    const upcomingSchedules = await prisma.schedule.findMany({
      where: {
        campaignId,
        startTime: { gte: today },
        status: 'scheduled',
      },
      orderBy: { startTime: 'asc' },
      take: 5,
    });

    const scheduleStats = await prisma.schedule.groupBy({
      by: ['status'],
      where: { campaignId },
      _count: true,
    });

    // 예산 요약
    const budgets = await prisma.budget.findMany({
      where: { campaignId },
    });

    const totalPlanned = budgets.reduce((sum, b) => sum + b.planned, 0);
    const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);

    const budgetByCategory = budgets.reduce((acc, b) => {
      if (!acc[b.category]) {
        acc[b.category] = { planned: 0, spent: 0 };
      }
      acc[b.category].planned += b.planned;
      acc[b.category].spent += b.spent;
      return acc;
    }, {} as Record<string, { planned: number; spent: number }>);

    // 유권자 통계
    const voters = await prisma.voterSegment.findMany({
      where: { campaignId },
    });

    const totalVoters = voters.reduce((sum, v) => sum + v.population, 0);
    const avgSupportRate = voters.length > 0
      ? voters.reduce((sum, v) => sum + (v.supportRate || 0) * v.population, 0) / totalVoters
      : null;

    const votersByRegion = voters.reduce((acc, v) => {
      if (!acc[v.region]) {
        acc[v.region] = { population: 0, weightedSupport: 0 };
      }
      acc[v.region].population += v.population;
      if (v.supportRate) {
        acc[v.region].weightedSupport += v.population * v.supportRate;
      }
      return acc;
    }, {} as Record<string, { population: number; weightedSupport: number }>);

    const votersByAge = voters.reduce((acc, v) => {
      const age = v.ageGroup || '미분류';
      if (!acc[age]) {
        acc[age] = { population: 0, weightedSupport: 0 };
      }
      acc[age].population += v.population;
      if (v.supportRate) {
        acc[age].weightedSupport += v.population * v.supportRate;
      }
      return acc;
    }, {} as Record<string, { population: number; weightedSupport: number }>);

    // 자원봉사자 통계
    const volunteerStats = await prisma.volunteer.aggregate({
      where: { campaignId },
      _count: true,
    });

    const activeVolunteers = await prisma.volunteer.count({
      where: { campaignId, status: 'active' },
    });

    // 공약 통계
    const pledgeStats = await prisma.pledge.groupBy({
      by: ['category'],
      where: { campaignId },
      _count: true,
    });

    const publishedPledges = await prisma.pledge.count({
      where: { campaignId, status: 'published' },
    });

    res.json({
      campaign: {
        ...campaign,
        dDay,
      },
      poll: {
        latest: latestPoll,
        trend: pollTrend.map(p => ({
          date: p.pollDate,
          supportRate: p.supportRate,
          competitor1: p.competitor1Rate,
          competitor2: p.competitor2Rate,
        })),
        change: pollTrend.length >= 2
          ? pollTrend[pollTrend.length - 1].supportRate - pollTrend[pollTrend.length - 2].supportRate
          : 0,
      },
      schedule: {
        upcoming: upcomingSchedules,
        stats: scheduleStats.reduce((acc, s) => {
          acc[s.status] = s._count;
          return acc;
        }, {} as Record<string, number>),
      },
      budget: {
        totalPlanned,
        totalSpent,
        remaining: totalPlanned - totalSpent,
        utilizationRate: totalPlanned > 0 ? (totalSpent / totalPlanned) * 100 : 0,
        byCategory: Object.entries(budgetByCategory).map(([category, data]) => ({
          category,
          ...data,
          utilizationRate: data.planned > 0 ? (data.spent / data.planned) * 100 : 0,
        })),
      },
      voters: {
        total: totalVoters,
        avgSupportRate: avgSupportRate ? Math.round(avgSupportRate * 10) / 10 : null,
        byRegion: Object.entries(votersByRegion).map(([region, data]) => ({
          region,
          population: data.population,
          supportRate: data.population > 0 
            ? Math.round((data.weightedSupport / data.population) * 10) / 10 
            : null,
        })),
        byAge: Object.entries(votersByAge).map(([ageGroup, data]) => ({
          ageGroup,
          population: data.population,
          supportRate: data.population > 0 
            ? Math.round((data.weightedSupport / data.population) * 10) / 10 
            : null,
        })),
      },
      volunteers: {
        total: volunteerStats._count,
        active: activeVolunteers,
      },
      pledges: {
        total: pledgeStats.reduce((sum, p) => sum + p._count, 0),
        published: publishedPledges,
        byCategory: pledgeStats.map(p => ({
          category: p.category,
          count: p._count,
        })),
      },
    });
  } catch (error) {
    console.error('대시보드 데이터 오류:', error);
    res.status(500).json({ error: '대시보드 데이터를 불러오는데 실패했습니다.' });
  }
});

// 빠른 통계 (간단한 요약)
router.get('/quick/:campaignId', async (req, res) => {
  try {
    const { campaignId } = req.params;
    
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      return res.status(404).json({ error: '캠페인을 찾을 수 없습니다.' });
    }

    const today = new Date();
    const dDay = Math.ceil((campaign.electionDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    const latestPoll = await prisma.pollResult.findFirst({
      where: { campaignId },
      orderBy: { pollDate: 'desc' },
    });

    const upcomingCount = await prisma.schedule.count({
      where: {
        campaignId,
        startTime: { gte: today },
        status: 'scheduled',
      },
    });

    const volunteerCount = await prisma.volunteer.count({
      where: { campaignId, status: 'active' },
    });

    res.json({
      dDay,
      supportRate: latestPoll?.supportRate || null,
      upcomingSchedules: upcomingCount,
      activeVolunteers: volunteerCount,
    });
  } catch (error) {
    res.status(500).json({ error: '통계를 불러오는데 실패했습니다.' });
  }
});

export default router;

