import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Calendar,
  Users,
  Wallet,
  TrendingUp,
  TrendingDown,
  FileText,
  UserCheck,
  Target,
  Download,
  Printer,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowRight,
  BarChart3,
  Activity,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import { format, differenceInDays } from 'date-fns';
import { ko } from 'date-fns/locale';
import Card, { StatCard } from '../components/Card';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import ExportDropdown from '../components/ExportDropdown';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { formatCurrency } from '../utils/export';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

export default function Dashboard() {
  const { currentCampaign } = useCampaign();

  const { data: dashboard, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['dashboard', currentCampaign?.id],
    queryFn: () => currentCampaign ? api.getDashboard(currentCampaign.id) : null,
    enabled: !!currentCampaign,
    refetchInterval: 60000, // 1분마다 자동 새로고침
  });

  if (!currentCampaign) {
    return (
      <Empty
        title="캠페인을 선택해주세요"
        description="왼쪽 사이드바에서 캠페인을 선택하거나 새 캠페인을 만들어주세요."
      />
    );
  }

  if (isLoading) {
    return <PageLoading />;
  }

  if (!dashboard) {
    return <Empty title="데이터를 불러올 수 없습니다" />;
  }

  const pollTrend = dashboard.poll.trend.map((p) => ({
    date: p.date ? format(new Date(p.date), 'M/d') : '',
    지지율: p.supportRate,
    경쟁1: p.competitor1,
    경쟁2: p.competitor2,
  }));

  // 캠페인 상태 계산
  const getCampaignStatus = () => {
    const dDay = dashboard.campaign.dDay;
    if (dDay < 0) return { status: 'completed', label: '선거 종료', color: 'text-slate-400' };
    if (dDay === 0) return { status: 'election', label: '선거일', color: 'text-red-400' };
    if (dDay <= 14) return { status: 'final', label: '공식 선거운동 기간', color: 'text-amber-400' };
    if (dDay <= 90) return { status: 'active', label: '본격 캠페인 기간', color: 'text-emerald-400' };
    return { status: 'preparing', label: '준비 단계', color: 'text-blue-400' };
  };

  const campaignStatus = getCampaignStatus();

  // 지역별 레이더 차트 데이터
  const radarData = dashboard.voters.byRegion.slice(0, 6).map(r => ({
    region: r.region,
    지지율: r.supportRate || 0,
    인구비율: dashboard.voters.total > 0 ? Math.round((r.population / dashboard.voters.total) * 100) : 0,
  }));

  // 내보내기용 데이터 변환
  const getExportData = () => {
    return [{
      캠페인명: dashboard.campaign.name,
      후보자: dashboard.campaign.candidate,
      정당: dashboard.campaign.party || '무소속',
      지역: dashboard.campaign.region,
      선거유형: dashboard.campaign.electionType,
      선거일: dashboard.campaign.electionDate ? format(new Date(dashboard.campaign.electionDate), 'yyyy-MM-dd') : '',
      'D-Day': dashboard.campaign.dDay,
      현재지지율: dashboard.poll.latest?.supportRate || '-',
      총유권자수: dashboard.voters.total,
      평균지지율: dashboard.voters.avgSupportRate || '-',
      총예산: dashboard.budget.totalPlanned,
      집행금액: dashboard.budget.totalSpent,
      집행률: dashboard.budget.utilizationRate.toFixed(1) + '%',
      활동봉사자: dashboard.volunteers.active,
      총봉사자: dashboard.volunteers.total,
      발표공약: dashboard.pledges.published,
      총공약: dashboard.pledges.total,
    }];
  };

  // 경쟁력 분석
  const getCompetitiveness = () => {
    if (!dashboard.poll.latest) return null;
    const myRate = dashboard.poll.latest.supportRate;
    const competitor1Rate = dashboard.poll.latest.competitor1Rate || 0;
    const gap = myRate - competitor1Rate;
    
    if (gap > 10) return { level: '우세', color: 'text-emerald-400', icon: CheckCircle };
    if (gap > 0) return { level: '경합 (소폭 우세)', color: 'text-blue-400', icon: Activity };
    if (gap > -5) return { level: '경합 (접전)', color: 'text-amber-400', icon: AlertTriangle };
    return { level: '열세', color: 'text-red-400', icon: AlertTriangle };
  };

  const competitiveness = getCompetitiveness();

  return (
    <div className="space-y-8" id="dashboard-content">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold text-white">{dashboard.campaign.candidate}</h1>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${campaignStatus.color} bg-slate-800`}>
              {campaignStatus.label}
            </span>
          </div>
          <p className="text-slate-400">
            {dashboard.campaign.region} · {dashboard.campaign.electionType} 선거
            {dashboard.campaign.party && ` · ${dashboard.campaign.party}`}
          </p>
          {dashboard.campaign.slogan && (
            <p className="text-blue-400 italic mt-2">"{dashboard.campaign.slogan}"</p>
          )}
        </div>
        
        <div className="flex items-center gap-3">
          {/* 새로고침 버튼 */}
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
            title="새로고침"
          >
            <RefreshCw className={`w-5 h-5 ${isFetching ? 'animate-spin' : ''}`} />
          </button>

          {/* 내보내기 */}
          <ExportDropdown
            data={getExportData()}
            filename={`캠페인_대시보드_${format(new Date(), 'yyyyMMdd')}`}
            headers={{
              캠페인명: '캠페인명',
              후보자: '후보자',
              정당: '정당',
              현재지지율: '현재 지지율(%)',
            }}
            printId="dashboard-content"
            printTitle={`${dashboard.campaign.candidate} 캠페인 현황 보고서`}
          />

          {/* D-day 카운터 */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="dday-counter px-8 py-4 rounded-2xl text-center"
          >
            <p className="text-blue-200 text-sm">선거일까지</p>
            <p className="text-4xl font-bold text-white">
              D{dashboard.campaign.dDay > 0 ? `-${dashboard.campaign.dDay}` : dashboard.campaign.dDay === 0 ? '-Day' : `+${Math.abs(dashboard.campaign.dDay)}`}
            </p>
            <p className="text-blue-200 text-xs mt-1">
              {dashboard.campaign.electionDate ? format(new Date(dashboard.campaign.electionDate), 'yyyy년 M월 d일', { locale: ko }) : ''}
            </p>
          </motion.div>
        </div>
      </div>

      {/* 핵심 지표 - 확장 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="현재 지지율"
          value={dashboard.poll.latest ? `${dashboard.poll.latest.supportRate}%` : '-'}
          subtitle={dashboard.poll.latest?.source}
          icon={<Target className="w-7 h-7 text-white" />}
          trend={dashboard.poll.change > 0 ? 'up' : dashboard.poll.change < 0 ? 'down' : 'neutral'}
          trendValue={dashboard.poll.change !== 0 ? `${Math.abs(dashboard.poll.change).toFixed(1)}%p` : '변동 없음'}
          color="blue"
        />
        <StatCard
          title="총 유권자 수"
          value={dashboard.voters.total.toLocaleString()}
          subtitle={dashboard.voters.avgSupportRate ? `평균 지지율 ${dashboard.voters.avgSupportRate}%` : undefined}
          icon={<Users className="w-7 h-7 text-white" />}
          color="green"
        />
        <StatCard
          title="예산 집행률"
          value={`${dashboard.budget.utilizationRate.toFixed(1)}%`}
          subtitle={`${formatCurrency(dashboard.budget.totalSpent)} / ${formatCurrency(dashboard.budget.totalPlanned)}`}
          icon={<Wallet className="w-7 h-7 text-white" />}
          color={dashboard.budget.utilizationRate > 90 ? 'red' : dashboard.budget.utilizationRate > 70 ? 'yellow' : 'yellow'}
        />
        <StatCard
          title="활동 자원봉사자"
          value={dashboard.volunteers.active}
          subtitle={`전체 ${dashboard.volunteers.total}명`}
          icon={<UserCheck className="w-7 h-7 text-white" />}
          color="purple"
        />
        <StatCard
          title="공약 발표"
          value={`${dashboard.pledges.published}/${dashboard.pledges.total}`}
          subtitle="발표 완료"
          icon={<FileText className="w-7 h-7 text-white" />}
          color="blue"
        />
      </div>

      {/* 경쟁력 분석 배너 */}
      {competitiveness && dashboard.poll.latest && (
        <Card className="bg-gradient-to-r from-slate-800 to-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl bg-slate-700 flex items-center justify-center`}>
                <competitiveness.icon className={`w-6 h-6 ${competitiveness.color}`} />
              </div>
              <div>
                <p className="text-slate-400 text-sm">현재 경쟁 상황</p>
                <p className={`text-xl font-bold ${competitiveness.color}`}>{competitiveness.level}</p>
              </div>
            </div>
            <div className="flex items-center gap-8">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-400">{dashboard.poll.latest.supportRate}%</p>
                <p className="text-xs text-slate-400">{dashboard.campaign.candidate}</p>
              </div>
              <div className="text-slate-500">vs</div>
              <div className="text-center">
                <p className="text-2xl font-bold text-red-400">{dashboard.poll.latest.competitor1Rate || '-'}%</p>
                <p className="text-xs text-slate-400">{dashboard.poll.latest.competitor1Name || '경쟁후보'}</p>
              </div>
              <div className="text-center px-4 py-2 bg-slate-700 rounded-lg">
                <p className={`text-lg font-bold ${(dashboard.poll.latest.supportRate - (dashboard.poll.latest.competitor1Rate || 0)) > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {(dashboard.poll.latest.supportRate - (dashboard.poll.latest.competitor1Rate || 0)) > 0 ? '+' : ''}
                  {(dashboard.poll.latest.supportRate - (dashboard.poll.latest.competitor1Rate || 0)).toFixed(1)}%p
                </p>
                <p className="text-xs text-slate-400">격차</p>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* 차트 섹션 - 3열 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 여론조사 추이 */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-400" />
              여론조사 추이
            </h2>
            {dashboard.poll.change !== 0 && (
              <div className={`flex items-center gap-1 text-sm ${dashboard.poll.change > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {dashboard.poll.change > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                {Math.abs(dashboard.poll.change).toFixed(1)}%p
              </div>
            )}
          </div>
          {pollTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={pollTrend}>
                <defs>
                  <linearGradient id="colorSupport" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 60]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number) => [`${value}%`, '']}
                />
                <Legend />
                <Area type="monotone" dataKey="지지율" stroke="#3b82f6" strokeWidth={3} fill="url(#colorSupport)" />
                <Line type="monotone" dataKey="경쟁1" stroke="#ef4444" strokeWidth={2} dot={{ fill: '#ef4444', r: 3 }} />
                <Line type="monotone" dataKey="경쟁2" stroke="#94a3b8" strokeWidth={2} dot={{ fill: '#94a3b8', r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <Empty title="여론조사 데이터 없음" description="아직 등록된 여론조사가 없습니다." />
          )}
        </Card>

        {/* 지역별 레이더 차트 */}
        <Card>
          <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-400" />
            지역별 분석
          </h2>
          {radarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="region" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <PolarRadiusAxis stroke="#334155" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Radar name="지지율" dataKey="지지율" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
                <Radar name="인구비율" dataKey="인구비율" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                <Legend />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <Empty title="지역 데이터 없음" />
          )}
        </Card>
      </div>

      {/* 예산 & 일정 섹션 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 예산 현황 */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Wallet className="w-5 h-5 text-amber-400" />
              예산 집행 현황
            </h2>
            <div className="text-right">
              <p className="text-sm text-slate-400">잔여 예산</p>
              <p className="text-lg font-bold text-emerald-400">{formatCurrency(dashboard.budget.remaining)}</p>
            </div>
          </div>
          {dashboard.budget.byCategory.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={dashboard.budget.byCategory} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                <XAxis type="number" stroke="#94a3b8" fontSize={12} tickFormatter={(v) => formatCurrency(v)} />
                <YAxis type="category" dataKey="category" stroke="#94a3b8" fontSize={12} width={80} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Legend />
                <Bar dataKey="planned" fill="#475569" name="계획" radius={[0, 4, 4, 0]} />
                <Bar dataKey="spent" fill="#3b82f6" name="집행" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Empty title="예산 데이터 없음" description="아직 등록된 예산이 없습니다." />
          )}
        </Card>

        {/* 다가오는 일정 */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-400" />
              다가오는 일정
            </h2>
            <a href="/schedules" className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1">
              전체 보기 <ArrowRight className="w-4 h-4" />
            </a>
          </div>
          {dashboard.schedule.upcoming.length > 0 ? (
            <div className="space-y-3 max-h-[280px] overflow-y-auto">
              {dashboard.schedule.upcoming.map((schedule, index) => (
                <motion.div
                  key={schedule.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 hover:border-blue-500/30 transition-colors"
                >
                  <div className="flex-shrink-0">
                    <div className={`w-3 h-3 rounded-full ${
                      schedule.priority === 'critical' ? 'bg-red-500 animate-pulse' :
                      schedule.priority === 'high' ? 'bg-amber-500' :
                      'bg-blue-500'
                    }`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate">{schedule.title}</p>
                    <p className="text-sm text-slate-400 flex items-center gap-2">
                      {schedule.location && (
                        <span className="truncate">{schedule.location}</span>
                      )}
                      <span className="badge badge-info text-xs">{schedule.type}</span>
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-medium text-white">
                      {schedule.startTime ? format(new Date(schedule.startTime), 'M월 d일') : ''}
                    </p>
                    <p className="text-xs text-slate-400">
                      {schedule.startTime ? format(new Date(schedule.startTime), 'HH:mm') : ''}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <Empty title="예정된 일정 없음" />
          )}
        </Card>
      </div>

      {/* 하단 섹션 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 공약 분포 */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-400" />
              공약 현황
            </h2>
            <span className="badge badge-info">
              {dashboard.pledges.published}/{dashboard.pledges.total}개 발표
            </span>
          </div>
          {dashboard.pledges.byCategory.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={dashboard.pledges.byCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={2}
                    dataKey="count"
                    nameKey="category"
                  >
                    {dashboard.pledges.byCategory.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {dashboard.pledges.byCategory.slice(0, 6).map((item, index) => (
                  <div key={item.category} className="flex items-center gap-2 text-sm">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="text-slate-400 truncate">{item.category}</span>
                    <span className="text-white font-medium ml-auto">{item.count}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <Empty title="공약 데이터 없음" />
          )}
        </Card>

        {/* 지역별 지지율 */}
        <Card className="lg:col-span-2">
          <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            지역별 유권자 현황
          </h2>
          {dashboard.voters.byRegion.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {dashboard.voters.byRegion.map((region, index) => {
                const supportRate = region.supportRate || 0;
                const barColor = supportRate >= 50 ? 'bg-emerald-500' : supportRate >= 40 ? 'bg-blue-500' : supportRate >= 30 ? 'bg-amber-500' : 'bg-red-500';
                
                return (
                  <motion.div
                    key={region.region}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 hover:border-blue-500/30 transition-colors"
                  >
                    <p className="text-sm text-slate-400 mb-2 truncate">{region.region}</p>
                    <p className="text-xl font-bold text-white mb-2">
                      {region.supportRate !== null ? `${region.supportRate}%` : '-'}
                    </p>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden mb-2">
                      <div 
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${supportRate}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      {region.population.toLocaleString()}명
                    </p>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <Empty title="유권자 데이터 없음" />
          )}
        </Card>
      </div>

      {/* 요약 보고서 (인쇄용) */}
      <Card className="print:block">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">캠페인 요약</h2>
          <p className="text-sm text-slate-400">
            생성일: {format(new Date(), 'yyyy년 M월 d일 HH:mm', { locale: ko })}
          </p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="p-3 bg-slate-800/50 rounded-lg">
            <p className="text-slate-400">캠페인 상태</p>
            <p className={`font-semibold ${campaignStatus.color}`}>{campaignStatus.label}</p>
          </div>
          <div className="p-3 bg-slate-800/50 rounded-lg">
            <p className="text-slate-400">선거까지</p>
            <p className="font-semibold text-white">D-{dashboard.campaign.dDay}</p>
          </div>
          <div className="p-3 bg-slate-800/50 rounded-lg">
            <p className="text-slate-400">예산 잔액</p>
            <p className="font-semibold text-emerald-400">{formatCurrency(dashboard.budget.remaining)}</p>
          </div>
          <div className="p-3 bg-slate-800/50 rounded-lg">
            <p className="text-slate-400">다음 일정</p>
            <p className="font-semibold text-white truncate">
              {dashboard.schedule.upcoming[0]?.title || '없음'}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
