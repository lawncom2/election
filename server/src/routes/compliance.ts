import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// 선거법 준수 규칙 시드 데이터
const DEFAULT_RULES = [
  // 예산 관련
  {
    code: 'BUDGET_MAYOR_METRO',
    name: '광역시장 선거비용 제한',
    category: 'budget',
    description: '광역시장 선거의 법정 선거비용 제한액',
    lawReference: '공직선거법 제122조',
    electionType: '광역시장',
    threshold: 1500000000, // 15억
    unit: 'won',
    severity: 'critical',
  },
  {
    code: 'BUDGET_MAYOR_CITY',
    name: '기초단체장 선거비용 제한',
    category: 'budget',
    description: '시장/군수/구청장 선거의 법정 선거비용 제한액',
    lawReference: '공직선거법 제122조',
    electionType: '기초단체장',
    threshold: 500000000, // 5억
    unit: 'won',
    severity: 'critical',
  },
  {
    code: 'BUDGET_COUNCIL_METRO',
    name: '광역의원 선거비용 제한',
    category: 'budget',
    description: '시/도의원 선거의 법정 선거비용 제한액',
    lawReference: '공직선거법 제122조',
    electionType: '광역의원',
    threshold: 150000000, // 1.5억
    unit: 'won',
    severity: 'critical',
  },
  {
    code: 'BUDGET_COUNCIL_LOCAL',
    name: '기초의원 선거비용 제한',
    category: 'budget',
    description: '시/군/구의원 선거의 법정 선거비용 제한액',
    lawReference: '공직선거법 제122조',
    electionType: '기초의원',
    threshold: 60000000, // 6천만원
    unit: 'won',
    severity: 'critical',
  },
  // 기부 관련
  {
    code: 'DONATION_INDIVIDUAL_LIMIT',
    name: '개인 기부금 한도',
    category: 'donation',
    description: '개인이 후보자에게 기부할 수 있는 최대 금액',
    lawReference: '정치자금법 제11조',
    threshold: 20000000, // 2천만원
    unit: 'won',
    severity: 'critical',
  },
  {
    code: 'DONATION_CORP_PROHIBITED',
    name: '법인 기부 금지',
    category: 'donation',
    description: '법인 또는 단체의 정치자금 기부 금지',
    lawReference: '정치자금법 제31조',
    severity: 'critical',
  },
  // 선거운동 기간
  {
    code: 'CAMPAIGN_PERIOD',
    name: '선거운동 기간',
    category: 'period',
    description: '선거일 전 14일부터 선거일 전일까지 선거운동 가능',
    lawReference: '공직선거법 제59조',
    threshold: 14,
    unit: 'day',
    severity: 'critical',
  },
  {
    code: 'EARLY_CAMPAIGN_PROHIBITED',
    name: '사전 선거운동 금지',
    category: 'period',
    description: '선거운동 기간 전 선거운동 금지',
    lawReference: '공직선거법 제254조',
    severity: 'critical',
  },
  // 선거운동 방법
  {
    code: 'DOOR_TO_DOOR_LIMIT',
    name: '호별 방문 제한',
    category: 'activity',
    description: '선거운동을 위한 호별 방문은 선거일 전 10일부터 가능',
    lawReference: '공직선거법 제106조',
    threshold: 10,
    unit: 'day',
    severity: 'warning',
  },
  {
    code: 'NIGHT_CAMPAIGN_PROHIBITED',
    name: '야간 선거운동 제한',
    category: 'activity',
    description: '오후 11시부터 오전 6시까지 확성장치 사용 금지',
    lawReference: '공직선거법 제79조',
    severity: 'warning',
  },
  // 홍보물 관련
  {
    code: 'POSTER_COUNT_LIMIT',
    name: '선거벽보 수량 제한',
    category: 'publicity',
    description: '읍/면/동마다 2매 이내',
    lawReference: '공직선거법 제64조',
    unit: 'count',
    severity: 'warning',
  },
  {
    code: 'LEAFLET_CONTENT_RULE',
    name: '선전물 내용 규제',
    category: 'publicity',
    description: '허위사실 및 비방 금지',
    lawReference: '공직선거법 제250조, 제251조',
    severity: 'critical',
  },
  {
    code: 'SNS_REALNAME',
    name: 'SNS 실명제',
    category: 'publicity',
    description: '인터넷 선거운동 시 실명 표기 의무',
    lawReference: '공직선거법 제82조의6',
    severity: 'warning',
  },
  // 선거일 관련
  {
    code: 'ELECTION_DAY_CAMPAIGN',
    name: '선거일 운동 금지',
    category: 'election_day',
    description: '선거 당일 선거운동 금지',
    lawReference: '공직선거법 제59조',
    severity: 'critical',
  },
];

// 기본 체크리스트 항목
const DEFAULT_CHECKLIST_ITEMS = [
  // 등록 관련
  { category: 'registration', item: '후보자 등록 신청', description: '선거일 전 24일까지', priority: 'critical' },
  { category: 'registration', item: '선거비용 제한액 확인', description: '선관위 고시 확인', priority: 'critical' },
  { category: 'registration', item: '회계책임자 선임', description: '후보자 등록 전까지', priority: 'critical' },
  { category: 'registration', item: '선거사무소 설치 신고', description: '선거운동 개시 전', priority: 'high' },
  // 재정 관련
  { category: 'finance', item: '선거비용 계좌 개설', description: '지정된 금융기관에 계좌 개설', priority: 'critical' },
  { category: 'finance', item: '기부금 영수증 발급', description: '모든 기부금에 대해 영수증 발급', priority: 'high' },
  { category: 'finance', item: '지출 영수증 보관', description: '모든 지출에 대한 증빙자료 보관', priority: 'high' },
  { category: 'finance', item: '선거비용 회계보고서 작성', description: '선거일 후 30일 이내', priority: 'critical' },
  // 선거운동 관련
  { category: 'campaign', item: '선거운동원 신고', description: '유급 선거운동원 명부 제출', priority: 'high' },
  { category: 'campaign', item: '선거운동 차량 등록', description: '선관위에 차량 신고', priority: 'medium' },
  { category: 'campaign', item: '확성장치 사용 신고', description: '사용 전 신고 필요', priority: 'medium' },
  // 홍보물 관련
  { category: 'publicity', item: '선거벽보 규격 확인', description: '법정 규격 준수', priority: 'high' },
  { category: 'publicity', item: '선거공보 내용 검토', description: '허위사실 여부 확인', priority: 'critical' },
  { category: 'publicity', item: 'SNS 게시물 실명 표기', description: '모든 게시물에 실명/연락처', priority: 'high' },
  // 선거일 관련
  { category: 'election_day', item: '투표참관인 신고', description: '선거일 전 2일까지', priority: 'medium' },
  { category: 'election_day', item: '개표참관인 신고', description: '선거일 전 2일까지', priority: 'medium' },
];

// 규칙 목록 조회
router.get('/rules', async (req, res) => {
  try {
    const { category, isActive } = req.query;
    const where: any = {};
    if (category) where.category = category;
    if (isActive !== undefined) where.isActive = isActive === 'true';

    // Prisma 모델이 로드되지 않은 경우 빈 배열 반환
    if (!prisma.complianceRule) {
      console.warn('ComplianceRule 모델이 로드되지 않았습니다. Prisma generate를 실행해주세요.');
      return res.json([]);
    }

    const rules = await prisma.complianceRule.findMany({
      where,
      orderBy: [{ category: 'asc' }, { severity: 'desc' }],
    });
    res.json(rules);
  } catch (error) {
    console.error('규칙 목록 조회 실패:', error);
    res.json([]); // 에러 시에도 빈 배열 반환하여 클라이언트 에러 방지
  }
});

// 규칙 초기화 (기본 규칙 생성)
router.post('/rules/init', async (req, res) => {
  try {
    // Prisma 모델 확인
    if (!prisma.complianceRule) {
      return res.status(500).json({ error: 'ComplianceRule 모델이 로드되지 않았습니다.' });
    }

    // 기존 규칙 조회
    const existingRules = await prisma.complianceRule.findMany({
      select: { code: true },
    });

    const existingCodes = new Set(existingRules.map(r => r.code));

    // 아직 추가되지 않은 규칙만 필터링
    const newRules = DEFAULT_RULES.filter(rule => !existingCodes.has(rule.code));

    if (newRules.length === 0) {
      const rules = await prisma.complianceRule.findMany();
      return res.json({ message: '모든 기본 규칙이 이미 존재합니다.', rules });
    }

    await prisma.complianceRule.createMany({
      data: newRules,
    });

    const rules = await prisma.complianceRule.findMany();
    res.json({ message: `${newRules.length}개의 기본 규칙이 생성되었습니다.`, rules });
  } catch (error) {
    console.error('규칙 초기화 실패:', error);
    res.status(500).json({ error: '규칙 초기화 실패' });
  }
});

// 캠페인 준수 상태 조회
router.get('/status/:campaignId', async (req, res) => {
  try {
    const { campaignId } = req.params;

    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        budgets: true,
      },
    });

    if (!campaign) {
      return res.status(404).json({ error: '캠페인을 찾을 수 없습니다.' });
    }

    // 예산 계산
    const totalSpent = campaign.budgets.reduce((sum, b) => sum + b.spent, 0);
    const totalPlanned = campaign.budgets.reduce((sum, b) => sum + b.planned, 0);

    // 선거일까지 남은 일수
    const daysToElection = Math.ceil(
      (new Date(campaign.electionDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );

    // 선거운동 기간 여부
    const isCampaignPeriod = daysToElection >= 0 && daysToElection <= 14;

    // 규칙 조회 (Prisma 모델 확인)
    let rules: any[] = [];
    let recentChecks: any[] = [];
    let checklists: any[] = [];

    try {
      if (prisma.complianceRule) {
        rules = await prisma.complianceRule.findMany({
          where: { isActive: true },
        });
      }
    } catch (e) {
      console.warn('ComplianceRule 조회 실패:', e);
    }

    try {
      if (prisma.complianceCheck) {
        recentChecks = await prisma.complianceCheck.findMany({
          where: { campaignId },
          include: { rule: true },
          orderBy: { checkedAt: 'desc' },
          take: 20,
        });
      }
    } catch (e) {
      console.warn('ComplianceCheck 조회 실패:', e);
    }

    try {
      if (prisma.complianceChecklist) {
        checklists = await prisma.complianceChecklist.findMany({
          where: { campaignId },
          orderBy: [{ priority: 'desc' }, { category: 'asc' }],
        });
      }
    } catch (e) {
      console.warn('ComplianceChecklist 조회 실패:', e);
    }

    const checklistStats = {
      total: checklists.length,
      completed: checklists.filter(c => c.isCompleted).length,
      pending: checklists.filter(c => !c.isCompleted).length,
      byCategory: {} as Record<string, { total: number; completed: number }>,
    };

    checklists.forEach(c => {
      if (!checklistStats.byCategory[c.category]) {
        checklistStats.byCategory[c.category] = { total: 0, completed: 0 };
      }
      checklistStats.byCategory[c.category].total++;
      if (c.isCompleted) checklistStats.byCategory[c.category].completed++;
    });

    // 자동 검증 수행
    const violations: any[] = [];
    const warnings: any[] = [];

    // 예산 한도 검증
    const budgetRule = rules.find(r => 
      r.category === 'budget' && 
      r.electionType?.includes(campaign.electionType)
    );

    if (budgetRule && budgetRule.threshold) {
      const percentage = (totalSpent / budgetRule.threshold) * 100;
      if (totalSpent > budgetRule.threshold) {
        violations.push({
          rule: budgetRule,
          currentValue: totalSpent,
          threshold: budgetRule.threshold,
          percentage,
          message: `선거비용 한도 초과: ${(totalSpent / 100000000).toFixed(1)}억원 / ${(budgetRule.threshold / 100000000).toFixed(1)}억원`,
        });
      } else if (percentage >= 90) {
        warnings.push({
          rule: budgetRule,
          currentValue: totalSpent,
          threshold: budgetRule.threshold,
          percentage,
          message: `선거비용 한도 90% 이상 사용: ${percentage.toFixed(1)}%`,
        });
      }
    }

    // 선거운동 기간 검증
    if (daysToElection > 14) {
      const periodRule = rules.find(r => r.code === 'EARLY_CAMPAIGN_PROHIBITED');
      if (periodRule) {
        warnings.push({
          rule: periodRule,
          message: `선거운동 기간 전입니다. 선거운동 개시까지 ${daysToElection - 14}일 남음`,
        });
      }
    }

    res.json({
      campaign: {
        id: campaign.id,
        name: campaign.name,
        electionType: campaign.electionType,
        electionDate: campaign.electionDate,
        daysToElection,
        isCampaignPeriod,
      },
      budget: {
        totalPlanned,
        totalSpent,
        budgetLimit: budgetRule?.threshold || null,
        percentage: budgetRule?.threshold ? (totalSpent / budgetRule.threshold) * 100 : null,
      },
      violations,
      warnings,
      recentChecks,
      checklists,
      checklistStats,
      rules: rules.length,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: '준수 상태 조회 실패' });
  }
});

// 체크리스트 초기화
router.post('/checklist/init/:campaignId', async (req, res) => {
  try {
    const { campaignId } = req.params;

    // Prisma 모델 확인
    if (!prisma.complianceChecklist) {
      return res.status(500).json({ error: 'ComplianceChecklist 모델이 로드되지 않았습니다.' });
    }

    // 기존 항목 조회
    const existingItems = await prisma.complianceChecklist.findMany({
      where: { campaignId },
      select: { item: true },
    });

    const existingItemNames = new Set(existingItems.map(i => i.item));

    // 아직 추가되지 않은 기본 항목만 필터링
    const newItems = DEFAULT_CHECKLIST_ITEMS.filter(
      item => !existingItemNames.has(item.item)
    );

    if (newItems.length === 0) {
      return res.json({ message: '모든 기본 체크리스트가 이미 존재합니다.', count: existingItems.length });
    }

    await prisma.complianceChecklist.createMany({
      data: newItems.map(item => ({
        ...item,
        campaignId,
      })),
    });

    const checklists = await prisma.complianceChecklist.findMany({
      where: { campaignId },
      orderBy: [{ priority: 'desc' }, { category: 'asc' }],
    });

    res.json({ message: `${newItems.length}개의 체크리스트가 추가되었습니다.`, checklists });
  } catch (error) {
    console.error('체크리스트 초기화 실패:', error);
    res.status(500).json({ error: '체크리스트 초기화 실패' });
  }
});

// 체크리스트 목록 조회
router.get('/checklist/:campaignId', async (req, res) => {
  try {
    const { campaignId } = req.params;
    const { category } = req.query;

    const where: any = { campaignId };
    if (category) where.category = category;

    const checklists = await prisma.complianceChecklist.findMany({
      where,
      orderBy: [{ priority: 'desc' }, { category: 'asc' }, { createdAt: 'asc' }],
    });

    res.json(checklists);
  } catch (error) {
    res.status(500).json({ error: '체크리스트 조회 실패' });
  }
});

// 체크리스트 항목 추가
router.post('/checklist', async (req, res) => {
  try {
    const checklist = await prisma.complianceChecklist.create({
      data: req.body,
    });
    res.json(checklist);
  } catch (error) {
    res.status(500).json({ error: '체크리스트 추가 실패' });
  }
});

// 체크리스트 항목 수정
router.put('/checklist/:id', async (req, res) => {
  try {
    const checklist = await prisma.complianceChecklist.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(checklist);
  } catch (error) {
    res.status(500).json({ error: '체크리스트 수정 실패' });
  }
});

// 체크리스트 완료 토글
router.patch('/checklist/:id/toggle', async (req, res) => {
  try {
    const existing = await prisma.complianceChecklist.findUnique({
      where: { id: req.params.id },
    });

    if (!existing) {
      return res.status(404).json({ error: '항목을 찾을 수 없습니다.' });
    }

    const checklist = await prisma.complianceChecklist.update({
      where: { id: req.params.id },
      data: {
        isCompleted: !existing.isCompleted,
        completedAt: !existing.isCompleted ? new Date() : null,
        completedBy: req.body.completedBy || null,
      },
    });

    res.json(checklist);
  } catch (error) {
    res.status(500).json({ error: '상태 변경 실패' });
  }
});

// 체크리스트 항목 삭제
router.delete('/checklist/:id', async (req, res) => {
  try {
    await prisma.complianceChecklist.delete({
      where: { id: req.params.id },
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '체크리스트 삭제 실패' });
  }
});

// 수동 검증 기록 추가
router.post('/check', async (req, res) => {
  try {
    const check = await prisma.complianceCheck.create({
      data: req.body,
      include: { rule: true },
    });
    res.json(check);
  } catch (error) {
    res.status(500).json({ error: '검증 기록 추가 실패' });
  }
});

// 검증 기록 조회
router.get('/checks/:campaignId', async (req, res) => {
  try {
    const { campaignId } = req.params;
    const { status, ruleCategory } = req.query;

    const where: any = { campaignId };
    if (status) where.status = status;

    const checks = await prisma.complianceCheck.findMany({
      where,
      include: { rule: true },
      orderBy: { checkedAt: 'desc' },
    });

    // 규칙 카테고리로 필터링
    const filtered = ruleCategory
      ? checks.filter(c => c.rule.category === ruleCategory)
      : checks;

    res.json(filtered);
  } catch (error) {
    res.status(500).json({ error: '검증 기록 조회 실패' });
  }
});

export default router;

