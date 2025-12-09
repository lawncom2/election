import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { generateAIResponse, ELECTION_SYSTEM_PROMPTS } from '../lib/gemini.js';
import { z } from 'zod';

const router = Router();

const chatSchema = z.object({
  campaignId: z.string().optional(),
  type: z.enum(['strategy', 'pollAnalysis', 'pledgeAdvisor', 'speechWriter', 'opponentAnalysis', 'voterAnalysis']),
  message: z.string().min(1, '메시지는 필수입니다'),
  context: z.string().optional(),
});

// AI 대화
router.post('/chat', async (req, res) => {
  try {
    const { campaignId, type, message, context } = chatSchema.parse(req.body);
    
    // 캠페인 컨텍스트 가져오기
    let campaignContext = context || '';
    if (campaignId) {
      const campaign = await prisma.campaign.findUnique({
        where: { id: campaignId },
        include: {
          pledges: { where: { status: 'published' }, take: 10 },
          pollResults: { take: 5, orderBy: { pollDate: 'desc' } },
          voters: true,
        },
      });
      
      if (campaign) {
        campaignContext += `
[캠페인 정보]
- 후보자: ${campaign.candidate}
- 정당: ${campaign.party || '무소속'}
- 지역: ${campaign.region}
- 선거유형: ${campaign.electionType}
- 선거일: ${campaign.electionDate.toLocaleDateString('ko-KR')}
- 슬로건: ${campaign.slogan || '없음'}

[주요 공약]
${campaign.pledges.map(p => `- ${p.title}: ${p.summary}`).join('\n') || '등록된 공약 없음'}

[최근 여론조사]
${campaign.pollResults.map(p => 
  `- ${p.pollDate.toLocaleDateString('ko-KR')}: 지지율 ${p.supportRate}% (${p.source})`
).join('\n') || '등록된 여론조사 없음'}
`;
      }
    }

    const aiResponse = await generateAIResponse(type, message, campaignContext);
    
    // 대화 기록 저장
    await prisma.aIConversation.create({
      data: {
        campaignId,
        type,
        userMessage: message,
        aiResponse,
      },
    });

    res.json({ 
      response: aiResponse,
      type,
    });
  } catch (error) {
    console.error('AI 응답 오류:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    if (error instanceof Error && error.message.includes('API 키')) {
      return res.status(503).json({ 
        error: 'Gemini API 키가 설정되지 않았습니다. 서버 환경변수를 확인해주세요.',
      });
    }
    res.status(500).json({ error: 'AI 응답 생성에 실패했습니다.' });
  }
});

// 전략 분석 요청
router.post('/strategy', async (req, res) => {
  try {
    const { campaignId, question } = req.body;
    
    let context = '';
    if (campaignId) {
      const campaign = await prisma.campaign.findUnique({
        where: { id: campaignId },
        include: {
          pledges: true,
          pollResults: { take: 5, orderBy: { pollDate: 'desc' } },
          voters: true,
          schedules: { where: { startTime: { gte: new Date() } }, take: 10 },
        },
      });
      
      if (campaign) {
        const totalVoters = campaign.voters.reduce((sum, v) => sum + v.population, 0);
        const avgSupport = campaign.voters.length > 0
          ? campaign.voters.reduce((sum, v) => sum + (v.supportRate || 0) * v.population, 0) / totalVoters
          : null;

        context = `
[캠페인 현황]
- 후보자: ${campaign.candidate} (${campaign.party || '무소속'})
- 지역: ${campaign.region}
- 선거: ${campaign.electionType}
- D-day: ${Math.ceil((campaign.electionDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))}일

[지지율 현황]
- 최근 여론조사: ${campaign.pollResults[0]?.supportRate || '없음'}%
- 추정 평균 지지율: ${avgSupport ? avgSupport.toFixed(1) : '데이터 없음'}%
- 총 유권자 수: ${totalVoters.toLocaleString()}명

[공약 현황]
- 총 공약 수: ${campaign.pledges.length}개
- 발표된 공약: ${campaign.pledges.filter(p => p.status === 'published').length}개

[향후 일정]
${campaign.schedules.slice(0, 5).map(s => 
  `- ${s.startTime.toLocaleDateString('ko-KR')}: ${s.title}`
).join('\n') || '등록된 일정 없음'}
`;
      }
    }

    const response = await generateAIResponse('strategy', question, context);
    
    await prisma.aIConversation.create({
      data: {
        campaignId,
        type: 'strategy',
        userMessage: question,
        aiResponse: response,
      },
    });

    res.json({ response });
  } catch (error) {
    console.error('전략 분석 오류:', error);
    res.status(500).json({ error: '전략 분석에 실패했습니다.' });
  }
});

// 여론 분석 요청
router.post('/poll-analysis', async (req, res) => {
  try {
    const { campaignId, question } = req.body;
    
    let context = '';
    if (campaignId) {
      const polls = await prisma.pollResult.findMany({
        where: { campaignId },
        orderBy: { pollDate: 'desc' },
        take: 10,
      });

      if (polls.length > 0) {
        context = `
[여론조사 데이터]
${polls.map(p => `
- 조사일: ${p.pollDate.toLocaleDateString('ko-KR')}
- 조사기관: ${p.source}
- 지지율: ${p.supportRate}%
- 경쟁후보1: ${p.competitor1Name || '-'} ${p.competitor1Rate || '-'}%
- 경쟁후보2: ${p.competitor2Name || '-'} ${p.competitor2Rate || '-'}%
- 부동층: ${p.undecided || '-'}%
- 표본수: ${p.sampleSize || '-'}명
- 오차범위: ±${p.marginError || '-'}%
`).join('\n')}
`;
      }
    }

    const response = await generateAIResponse('pollAnalysis', question, context);
    
    await prisma.aIConversation.create({
      data: {
        campaignId,
        type: 'poll_analysis',
        userMessage: question,
        aiResponse: response,
      },
    });

    res.json({ response });
  } catch (error) {
    console.error('여론 분석 오류:', error);
    res.status(500).json({ error: '여론 분석에 실패했습니다.' });
  }
});

// 공약 제안 요청
router.post('/pledge-advice', async (req, res) => {
  try {
    const { campaignId, question, category } = req.body;
    
    let context = '';
    if (campaignId) {
      const campaign = await prisma.campaign.findUnique({
        where: { id: campaignId },
        include: {
          pledges: true,
          voters: true,
        },
      });
      
      if (campaign) {
        const keyIssues = campaign.voters
          .filter(v => v.keyIssues)
          .flatMap(v => JSON.parse(v.keyIssues || '[]'))
          .reduce((acc, issue) => {
            acc[issue] = (acc[issue] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);

        context = `
[지역 정보]
- 지역: ${campaign.region}
- 선거유형: ${campaign.electionType}

[기존 공약]
${campaign.pledges.map(p => `- [${p.category}] ${p.title}: ${p.summary}`).join('\n') || '없음'}

[주요 관심 이슈]
${Object.entries(keyIssues).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([issue, count]) => `- ${issue}: ${count}회 언급`).join('\n') || '데이터 없음'}

${category ? `[요청 분야: ${category}]` : ''}
`;
      }
    }

    const response = await generateAIResponse('pledgeAdvisor', question, context);
    
    await prisma.aIConversation.create({
      data: {
        campaignId,
        type: 'pledge',
        userMessage: question,
        aiResponse: response,
      },
    });

    res.json({ response });
  } catch (error) {
    console.error('공약 제안 오류:', error);
    res.status(500).json({ error: '공약 제안에 실패했습니다.' });
  }
});

// 연설문 작성 요청
router.post('/speech', async (req, res) => {
  try {
    const { campaignId, topic, audience, duration } = req.body;
    
    let context = '';
    if (campaignId) {
      const campaign = await prisma.campaign.findUnique({
        where: { id: campaignId },
        include: { pledges: { where: { status: 'published' } } },
      });
      
      if (campaign) {
        context = `
[후보자 정보]
- 이름: ${campaign.candidate}
- 정당: ${campaign.party || '무소속'}
- 지역: ${campaign.region}
- 슬로건: ${campaign.slogan || '없음'}

[주요 공약]
${campaign.pledges.slice(0, 5).map(p => `- ${p.title}: ${p.summary}`).join('\n')}

[연설 조건]
- 주제: ${topic}
- 대상 청중: ${audience || '일반 유권자'}
- 예상 시간: ${duration || '5분'}
`;
      }
    }

    const response = await generateAIResponse('speechWriter', 
      `다음 조건에 맞는 선거 연설문을 작성해주세요:\n${topic}`, 
      context
    );
    
    await prisma.aIConversation.create({
      data: {
        campaignId,
        type: 'speech',
        userMessage: topic,
        aiResponse: response,
      },
    });

    res.json({ response });
  } catch (error) {
    console.error('연설문 작성 오류:', error);
    res.status(500).json({ error: '연설문 작성에 실패했습니다.' });
  }
});

// 대화 기록 조회
router.get('/history', async (req, res) => {
  try {
    const { campaignId, type, limit = 20 } = req.query;
    
    const where: any = {};
    if (campaignId) where.campaignId = campaignId;
    if (type) where.type = type;

    const conversations = await prisma.aIConversation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Number(limit),
      include: { campaign: { select: { name: true } } },
    });

    res.json(conversations);
  } catch (error) {
    res.status(500).json({ error: '대화 기록을 불러오는데 실패했습니다.' });
  }
});

// AI 기능 타입 목록
router.get('/types', async (req, res) => {
  res.json([
    { id: 'strategy', name: '선거 전략', description: '선거 전략 수립 및 조언' },
    { id: 'pollAnalysis', name: '여론 분석', description: '여론조사 결과 분석 및 해석' },
    { id: 'pledgeAdvisor', name: '공약 조언', description: '공약 제안 및 개선 조언' },
    { id: 'speechWriter', name: '연설문', description: '선거 연설문 작성' },
    { id: 'opponentAnalysis', name: '경쟁 분석', description: '경쟁 후보 분석 및 대응 전략' },
    { id: 'voterAnalysis', name: '유권자 분석', description: '유권자 세그먼트 분석 및 전략' },
  ]);
});

export default router;

