import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// ============ 팀 관리 ============

// 팀 목록 조회
router.get('/teams/:campaignId', async (req, res) => {
  try {
    const teams = await prisma.team.findMany({
      where: { campaignId: req.params.campaignId },
      include: {
        members: true,
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json(teams);
  } catch (error) {
    res.status(500).json({ error: '팀 목록 조회 실패' });
  }
});

// 팀 생성
router.post('/teams', async (req, res) => {
  try {
    const team = await prisma.team.create({
      data: req.body,
    });
    res.json(team);
  } catch (error) {
    res.status(500).json({ error: '팀 생성 실패' });
  }
});

// 팀 수정
router.put('/teams/:id', async (req, res) => {
  try {
    const team = await prisma.team.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(team);
  } catch (error) {
    res.status(500).json({ error: '팀 수정 실패' });
  }
});

// 팀 삭제
router.delete('/teams/:id', async (req, res) => {
  try {
    await prisma.team.delete({
      where: { id: req.params.id },
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '팀 삭제 실패' });
  }
});

// ============ 조직원 관리 ============

// 조직원 목록 조회
router.get('/members/:campaignId', async (req, res) => {
  try {
    const members = await prisma.organizationMember.findMany({
      where: { campaignId: req.params.campaignId },
      include: {
        team: true,
      },
      orderBy: [{ isLeader: 'desc' }, { role: 'asc' }, { name: 'asc' }],
    });
    res.json(members);
  } catch (error) {
    res.status(500).json({ error: '조직원 목록 조회 실패' });
  }
});

// 조직원 생성
router.post('/members', async (req, res) => {
  try {
    const member = await prisma.organizationMember.create({
      data: req.body,
    });
    res.json(member);
  } catch (error) {
    res.status(500).json({ error: '조직원 생성 실패' });
  }
});

// 조직원 수정
router.put('/members/:id', async (req, res) => {
  try {
    const member = await prisma.organizationMember.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(member);
  } catch (error) {
    res.status(500).json({ error: '조직원 수정 실패' });
  }
});

// 조직원 삭제
router.delete('/members/:id', async (req, res) => {
  try {
    await prisma.organizationMember.delete({
      where: { id: req.params.id },
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '조직원 삭제 실패' });
  }
});

// 조직 통계
router.get('/stats/:campaignId', async (req, res) => {
  try {
    const [totalMembers, activeMembers, teams, leaders] = await Promise.all([
      prisma.organizationMember.count({
        where: { campaignId: req.params.campaignId },
      }),
      prisma.organizationMember.count({
        where: { campaignId: req.params.campaignId, status: 'active' },
      }),
      prisma.team.count({
        where: { campaignId: req.params.campaignId },
      }),
      prisma.organizationMember.count({
        where: { campaignId: req.params.campaignId, isLeader: true },
      }),
    ]);

    // 부서별 통계
    const byDepartment = await prisma.organizationMember.groupBy({
      by: ['department'],
      where: { campaignId: req.params.campaignId },
      _count: true,
    });

    // 역할별 통계
    const byRole = await prisma.organizationMember.groupBy({
      by: ['role'],
      where: { campaignId: req.params.campaignId },
      _count: true,
    });

    res.json({
      totalMembers,
      activeMembers,
      teams,
      leaders,
      byDepartment: byDepartment.map(d => ({
        department: d.department || '미배정',
        count: d._count,
      })),
      byRole: byRole.map(r => ({
        role: r.role,
        count: r._count,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: '통계 조회 실패' });
  }
});

export default router;

