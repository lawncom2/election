import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 데이터베이스 시드 시작...');

  // 샘플 캠페인 생성
  const campaign = await prisma.campaign.create({
    data: {
      name: '2026 OO시장 선거 캠페인',
      candidate: '홍길동',
      party: '국민의힘',
      region: '경기도 OO시',
      electionType: '시장',
      electionDate: new Date('2026-06-03'),
      slogan: '시민과 함께하는 변화, 새로운 OO시',
      description: '2026년 지방선거 OO시장 출마 캠페인',
      status: 'preparing',
    },
  });

  console.log('✅ 캠페인 생성 완료');

  // 샘플 일정 생성
  const schedules = [
    {
      title: '예비후보자 등록',
      type: 'deadline',
      startTime: new Date('2026-03-14'),
      priority: 'critical',
      description: '예비후보자 등록 마감일',
    },
    {
      title: '출정식',
      type: 'rally',
      startTime: new Date('2026-05-20T10:00:00'),
      endTime: new Date('2026-05-20T12:00:00'),
      location: 'OO시청 광장',
      priority: 'high',
    },
    {
      title: '전통시장 방문',
      type: 'rally',
      startTime: new Date('2026-05-21T09:00:00'),
      endTime: new Date('2026-05-21T11:00:00'),
      location: 'OO전통시장',
      priority: 'medium',
    },
    {
      title: '청년 타운홀 미팅',
      type: 'meeting',
      startTime: new Date('2026-05-22T19:00:00'),
      endTime: new Date('2026-05-22T21:00:00'),
      location: 'OO시 청년센터',
      priority: 'high',
    },
    {
      title: '공식 후보자 등록',
      type: 'deadline',
      startTime: new Date('2026-05-14'),
      priority: 'critical',
    },
    {
      title: 'TV 토론회',
      type: 'media',
      startTime: new Date('2026-05-28T20:00:00'),
      endTime: new Date('2026-05-28T22:00:00'),
      location: 'OO방송국',
      priority: 'critical',
    },
  ];

  for (const schedule of schedules) {
    await prisma.schedule.create({
      data: {
        campaignId: campaign.id,
        ...schedule,
      },
    });
  }

  console.log('✅ 일정 생성 완료');

  // 샘플 유권자 세그먼트 생성
  const voterSegments = [
    { name: '중앙동 20대', region: '중앙동', ageGroup: '20대', population: 15000, supportRate: 35.5, keyIssues: JSON.stringify(['일자리', '주거', '문화시설']) },
    { name: '중앙동 30대', region: '중앙동', ageGroup: '30대', population: 22000, supportRate: 42.3, keyIssues: JSON.stringify(['보육', '교육', '교통']) },
    { name: '중앙동 40대', region: '중앙동', ageGroup: '40대', population: 25000, supportRate: 48.7, keyIssues: JSON.stringify(['교육', '경제', '안전']) },
    { name: '중앙동 50대', region: '중앙동', ageGroup: '50대', population: 20000, supportRate: 52.1, keyIssues: JSON.stringify(['의료', '복지', '경제']) },
    { name: '중앙동 60대이상', region: '중앙동', ageGroup: '60대이상', population: 18000, supportRate: 55.8, keyIssues: JSON.stringify(['복지', '의료', '안전']) },
    { name: '북부동 20대', region: '북부동', ageGroup: '20대', population: 12000, supportRate: 32.1, keyIssues: JSON.stringify(['일자리', '교통', '문화시설']) },
    { name: '북부동 30대', region: '북부동', ageGroup: '30대', population: 18000, supportRate: 38.5, keyIssues: JSON.stringify(['보육', '주거', '교통']) },
    { name: '북부동 40대', region: '북부동', ageGroup: '40대', population: 20000, supportRate: 45.2, keyIssues: JSON.stringify(['교육', '환경', '교통']) },
    { name: '남부동 30대', region: '남부동', ageGroup: '30대', population: 16000, supportRate: 40.8, keyIssues: JSON.stringify(['주거', '보육', '교육']) },
    { name: '남부동 40대', region: '남부동', ageGroup: '40대', population: 19000, supportRate: 47.5, keyIssues: JSON.stringify(['교육', '환경', '경제']) },
  ];

  for (const segment of voterSegments) {
    await prisma.voterSegment.create({
      data: {
        campaignId: campaign.id,
        ...segment,
      },
    });
  }

  console.log('✅ 유권자 세그먼트 생성 완료');

  // 샘플 예산 생성
  const budgets = [
    { category: '인건비', item: '선거사무원 급여', planned: 50000000, spent: 15000000 },
    { category: '인건비', item: '자원봉사자 활동비', planned: 10000000, spent: 3000000 },
    { category: '홍보비', item: '현수막 제작', planned: 15000000, spent: 8000000 },
    { category: '홍보비', item: '전단지 인쇄', planned: 8000000, spent: 2000000 },
    { category: '홍보비', item: '온라인 광고', planned: 20000000, spent: 5000000 },
    { category: '홍보비', item: '선거공보물', planned: 12000000, spent: 0 },
    { category: '행사비', item: '출정식', planned: 5000000, spent: 0 },
    { category: '행사비', item: '유세 차량', planned: 8000000, spent: 2000000 },
    { category: '사무실비', item: '선거사무소 임대', planned: 15000000, spent: 10000000 },
    { category: '사무실비', item: '사무용품', planned: 3000000, spent: 1500000 },
    { category: '기타', item: '예비비', planned: 10000000, spent: 0 },
  ];

  for (const budget of budgets) {
    await prisma.budget.create({
      data: {
        campaignId: campaign.id,
        ...budget,
      },
    });
  }

  console.log('✅ 예산 생성 완료');

  // 샘플 자원봉사자 생성
  const volunteers = [
    { name: '김철수', phone: '010-1234-5678', region: '중앙동', skills: JSON.stringify(['운전', '홍보']), status: 'active' as const },
    { name: '이영희', phone: '010-2345-6789', region: '북부동', skills: JSON.stringify(['SNS', '디자인']), status: 'active' as const },
    { name: '박민수', phone: '010-3456-7890', region: '남부동', skills: JSON.stringify(['연설', '조직']), status: 'active' as const },
    { name: '최지영', phone: '010-4567-8901', region: '중앙동', skills: JSON.stringify(['회계', '사무']), status: 'active' as const },
    { name: '정현우', phone: '010-5678-9012', region: '북부동', skills: JSON.stringify(['영상편집', 'SNS']), status: 'active' as const },
  ];

  for (const volunteer of volunteers) {
    await prisma.volunteer.create({
      data: {
        campaignId: campaign.id,
        ...volunteer,
      },
    });
  }

  console.log('✅ 자원봉사자 생성 완료');

  // 샘플 공약 생성
  const pledges = [
    { 
      category: '경제/일자리', 
      title: '청년 일자리 5천개 창출', 
      summary: '지역 기업과 협력하여 5년간 청년 일자리 5천개 창출',
      details: '지역 중소기업 지원 확대, 청년창업 지원센터 설립, 공공일자리 확대',
      targetGroup: '청년층',
      priority: 10,
      status: 'published' as const,
    },
    { 
      category: '복지/보건', 
      title: '무상 급식 확대', 
      summary: '고등학교까지 무상급식 확대 및 급식 질 개선',
      details: '친환경 식재료 사용, 영양사 확충, 조리시설 현대화',
      targetGroup: '학부모, 학생',
      priority: 9,
      status: 'published' as const,
    },
    { 
      category: '교육', 
      title: '스마트 교육 인프라 구축', 
      summary: '모든 학교에 스마트 교육 시설 완비',
      details: '태블릿 PC 지급, 무선인터넷 확대, AI 교육 프로그램 도입',
      targetGroup: '학생, 학부모',
      priority: 8,
      status: 'published' as const,
    },
    { 
      category: '교통', 
      title: '대중교통 무료 환승 확대', 
      summary: '시내버스-지하철 무료 환승 시간 60분으로 확대',
      details: '환승 할인율 확대, 심야버스 노선 확충',
      targetGroup: '전 시민',
      priority: 7,
      status: 'published' as const,
    },
    { 
      category: '환경', 
      title: '탄소중립 도시 선언', 
      summary: '2030년까지 탄소 배출량 50% 감축',
      details: '태양광 설치 지원, 전기차 충전소 확대, 녹지 확충',
      targetGroup: '전 시민',
      priority: 6,
      status: 'draft' as const,
    },
    { 
      category: '안전/치안', 
      title: 'CCTV 2배 확대', 
      summary: '범죄 예방을 위한 CCTV 설치 2배 확대',
      details: 'AI 기반 범죄 예방 시스템, 야간 순찰 강화',
      targetGroup: '전 시민',
      priority: 5,
      status: 'draft' as const,
    },
  ];

  for (const pledge of pledges) {
    await prisma.pledge.create({
      data: {
        campaignId: campaign.id,
        ...pledge,
      },
    });
  }

  console.log('✅ 공약 생성 완료');

  // 샘플 여론조사 생성
  const polls = [
    { pollDate: new Date('2025-12-01'), source: 'OO리서치', supportRate: 38.5, competitor1Name: '김경쟁', competitor1Rate: 35.2, competitor2Name: '이도전', competitor2Rate: 12.3, undecided: 14.0, sampleSize: 1000, marginError: 3.1 },
    { pollDate: new Date('2026-01-15'), source: '한국갤럽', supportRate: 40.2, competitor1Name: '김경쟁', competitor1Rate: 34.8, competitor2Name: '이도전', competitor2Rate: 11.5, undecided: 13.5, sampleSize: 1200, marginError: 2.8 },
    { pollDate: new Date('2026-02-01'), source: 'OO리서치', supportRate: 42.1, competitor1Name: '김경쟁', competitor1Rate: 33.5, competitor2Name: '이도전', competitor2Rate: 10.8, undecided: 13.6, sampleSize: 1000, marginError: 3.1 },
    { pollDate: new Date('2026-03-01'), source: '리얼미터', supportRate: 43.5, competitor1Name: '김경쟁', competitor1Rate: 32.1, competitor2Name: '이도전', competitor2Rate: 10.2, undecided: 14.2, sampleSize: 1500, marginError: 2.5 },
  ];

  for (const poll of polls) {
    await prisma.pollResult.create({
      data: {
        campaignId: campaign.id,
        ...poll,
      },
    });
  }

  console.log('✅ 여론조사 생성 완료');

  console.log('🎉 데이터베이스 시드 완료!');
  console.log(`📋 캠페인 ID: ${campaign.id}`);
}

main()
  .catch((e) => {
    console.error('❌ 시드 오류:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

