import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// ============ 콘텐츠 관리 ============

// 콘텐츠 목록 조회
router.get('/:campaignId', async (req, res) => {
  try {
    const { type, status } = req.query;
    const where: any = { campaignId: req.params.campaignId };
    
    if (type) where.type = type;
    if (status) where.status = status;

    const contents = await prisma.content.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    res.json(contents);
  } catch (error) {
    res.status(500).json({ error: '콘텐츠 목록 조회 실패' });
  }
});

// 콘텐츠 상세 조회
router.get('/detail/:id', async (req, res) => {
  try {
    const content = await prisma.content.findUnique({
      where: { id: req.params.id },
    });
    res.json(content);
  } catch (error) {
    res.status(500).json({ error: '콘텐츠 조회 실패' });
  }
});

// 콘텐츠 생성
router.post('/', async (req, res) => {
  try {
    const content = await prisma.content.create({
      data: req.body,
    });
    res.json(content);
  } catch (error) {
    res.status(500).json({ error: '콘텐츠 생성 실패' });
  }
});

// 콘텐츠 수정
router.put('/:id', async (req, res) => {
  try {
    const content = await prisma.content.update({
      where: { id: req.params.id },
      data: {
        ...req.body,
        version: { increment: 1 },
      },
    });
    res.json(content);
  } catch (error) {
    res.status(500).json({ error: '콘텐츠 수정 실패' });
  }
});

// 콘텐츠 삭제
router.delete('/:id', async (req, res) => {
  try {
    await prisma.content.delete({
      where: { id: req.params.id },
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '콘텐츠 삭제 실패' });
  }
});

// 콘텐츠 상태 변경
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const updateData: any = { status };

    if (status === 'published') {
      updateData.publishedAt = new Date();
    }

    const content = await prisma.content.update({
      where: { id: req.params.id },
      data: updateData,
    });
    res.json(content);
  } catch (error) {
    res.status(500).json({ error: '상태 변경 실패' });
  }
});

// ============ 템플릿 관리 ============

// 템플릿 목록 조회
router.get('/templates/list', async (req, res) => {
  try {
    const { type } = req.query;
    const where: any = {};
    if (type) where.type = type;

    const templates = await prisma.contentTemplate.findMany({
      where,
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    });
    res.json(templates);
  } catch (error) {
    res.status(500).json({ error: '템플릿 목록 조회 실패' });
  }
});

// 템플릿 생성
router.post('/templates', async (req, res) => {
  try {
    const template = await prisma.contentTemplate.create({
      data: req.body,
    });
    res.json(template);
  } catch (error) {
    res.status(500).json({ error: '템플릿 생성 실패' });
  }
});

// 템플릿 수정
router.put('/templates/:id', async (req, res) => {
  try {
    const template = await prisma.contentTemplate.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(template);
  } catch (error) {
    res.status(500).json({ error: '템플릿 수정 실패' });
  }
});

// 템플릿 삭제
router.delete('/templates/:id', async (req, res) => {
  try {
    await prisma.contentTemplate.delete({
      where: { id: req.params.id },
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '템플릿 삭제 실패' });
  }
});

// 콘텐츠 통계
router.get('/stats/:campaignId', async (req, res) => {
  try {
    const [total, published, drafts, byType] = await Promise.all([
      prisma.content.count({
        where: { campaignId: req.params.campaignId },
      }),
      prisma.content.count({
        where: { campaignId: req.params.campaignId, status: 'published' },
      }),
      prisma.content.count({
        where: { campaignId: req.params.campaignId, status: 'draft' },
      }),
      prisma.content.groupBy({
        by: ['type'],
        where: { campaignId: req.params.campaignId },
        _count: true,
      }),
    ]);

    res.json({
      total,
      published,
      drafts,
      review: total - published - drafts,
      byType: byType.map(t => ({
        type: t.type,
        count: t._count,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: '통계 조회 실패' });
  }
});

export default router;

