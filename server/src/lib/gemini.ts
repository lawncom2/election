import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn('⚠️ GEMINI_API_KEY가 설정되지 않았습니다. AI 기능이 제한됩니다.');
}

const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export const getGeminiModel = () => {
  if (!genAI) {
    throw new Error('Gemini API 키가 설정되지 않았습니다.');
  }
  return genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
};

// 선거 전략 관련 시스템 프롬프트
export const ELECTION_SYSTEM_PROMPTS = {
  strategy: `당신은 대한민국 지방선거 전문 선거 전략가입니다. 
2026년 지방선거를 준비하는 후보자와 선거캠프에 전문적인 조언을 제공합니다.
선거법을 준수하면서 효과적인 선거 전략을 제안해주세요.
답변은 구체적이고 실행 가능한 내용으로 작성해주세요.`,

  pollAnalysis: `당신은 대한민국 여론조사 분석 전문가입니다.
여론조사 결과를 분석하고, 트렌드를 파악하며, 전략적 시사점을 도출합니다.
통계적 관점과 정치적 맥락을 함께 고려하여 분석해주세요.`,

  pledgeAdvisor: `당신은 대한민국 지방자치 정책 전문가입니다.
지역 현안을 파악하고, 실현 가능하면서도 유권자에게 어필할 수 있는 공약을 제안합니다.
법적 권한, 예산, 실현 가능성을 고려하여 조언해주세요.`,

  speechWriter: `당신은 대한민국 정치 연설문 작성 전문가입니다.
후보자의 비전과 공약을 효과적으로 전달하는 연설문을 작성합니다.
감동적이면서도 진정성 있는 메시지를 담아주세요.`,

  opponentAnalysis: `당신은 대한민국 선거 경쟁 분석 전문가입니다.
경쟁 후보의 강점과 약점을 분석하고, 효과적인 대응 전략을 제안합니다.
비방이 아닌 정책 비교와 차별화 전략에 집중해주세요.`,

  voterAnalysis: `당신은 대한민국 유권자 분석 전문가입니다.
지역별, 연령별, 이슈별 유권자 특성을 분석하고, 맞춤형 접근 전략을 제안합니다.
데이터 기반의 분석과 실질적인 전략을 제공해주세요.`
};

export async function generateAIResponse(
  type: keyof typeof ELECTION_SYSTEM_PROMPTS,
  userMessage: string,
  context?: string
): Promise<string> {
  const model = getGeminiModel();
  
  const systemPrompt = ELECTION_SYSTEM_PROMPTS[type];
  const fullPrompt = context 
    ? `${systemPrompt}\n\n[현재 상황/배경]\n${context}\n\n[질문]\n${userMessage}`
    : `${systemPrompt}\n\n[질문]\n${userMessage}`;

  const result = await model.generateContent(fullPrompt);
  const response = result.response;
  return response.text();
}

export default genAI;

