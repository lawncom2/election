import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Scale,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  DollarSign,
  Calendar,
  Users,
  Megaphone,
  Vote,
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  Info,
  ChevronRight,
  Shield,
  AlertCircle,
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { ko } from 'date-fns/locale';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import ExportDropdown from '../components/ExportDropdown';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { ComplianceChecklist, ComplianceRule } from '../types';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

const CATEGORY_INFO = {
  registration: { label: '등록/신고', icon: FileText, color: 'from-blue-500 to-blue-700' },
  finance: { label: '재정/회계', icon: DollarSign, color: 'from-emerald-500 to-emerald-700' },
  campaign: { label: '선거운동', icon: Megaphone, color: 'from-purple-500 to-purple-700' },
  publicity: { label: '홍보물', icon: Users, color: 'from-amber-500 to-amber-700' },
  election_day: { label: '선거일', icon: Vote, color: 'from-red-500 to-red-700' },
  budget: { label: '예산', icon: DollarSign, color: 'from-emerald-500 to-emerald-700' },
  period: { label: '기간', icon: Calendar, color: 'from-blue-500 to-blue-700' },
  activity: { label: '활동', icon: Megaphone, color: 'from-purple-500 to-purple-700' },
  donation: { label: '기부금', icon: DollarSign, color: 'from-amber-500 to-amber-700' },
};

const SEVERITY_COLORS = {
  info: 'bg-blue-500',
  warning: 'bg-amber-500',
  critical: 'bg-red-500',
};

const PRIORITY_COLORS = {
  low: 'bg-slate-500',
  medium: 'bg-blue-500',
  high: 'bg-amber-500',
  critical: 'bg-red-500',
};

export default function Compliance() {
  const { currentCampaign } = useCampaign();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'overview' | 'checklist' | 'rules'>('overview');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ComplianceChecklist | null>(null);

  // Queries
  const { data: status, isLoading: statusLoading, refetch: refetchStatus } = useQuery({
    queryKey: ['compliance-status', currentCampaign?.id],
    queryFn: () => currentCampaign ? api.getComplianceStatus(currentCampaign.id) : null,
    enabled: !!currentCampaign,
  });

  const { data: rules = [], isLoading: rulesLoading } = useQuery({
    queryKey: ['compliance-rules'],
    queryFn: () => api.getComplianceRules(),
  });

  // 규칙 초기화
  const initRulesMutation = useMutation({
    mutationFn: api.initComplianceRules,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance-rules'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-status'] });
      toast.success('선거법 규칙이 초기화되었습니다.');
    },
    onError: () => toast.error('규칙 초기화에 실패했습니다.'),
  });

  // 체크리스트 초기화
  const initChecklistMutation = useMutation({
    mutationFn: () => currentCampaign ? api.initComplianceChecklist(currentCampaign.id) : Promise.reject(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance-status'] });
      toast.success('체크리스트가 초기화되었습니다.');
    },
    onError: () => toast.error('체크리스트 초기화에 실패했습니다.'),
  });

  // 체크리스트 토글
  const toggleChecklistMutation = useMutation({
    mutationFn: (id: string) => api.toggleComplianceChecklist(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance-status'] });
    },
    onError: () => toast.error('상태 변경에 실패했습니다.'),
  });

  // 체크리스트 추가
  const createChecklistMutation = useMutation({
    mutationFn: api.createComplianceChecklist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance-status'] });
      toast.success('항목이 추가되었습니다.');
      setIsModalOpen(false);
    },
    onError: () => toast.error('항목 추가에 실패했습니다.'),
  });

  // 체크리스트 수정
  const updateChecklistMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ComplianceChecklist> }) =>
      api.updateComplianceChecklist(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance-status'] });
      toast.success('항목이 수정되었습니다.');
      setIsModalOpen(false);
      setEditingItem(null);
    },
    onError: () => toast.error('항목 수정에 실패했습니다.'),
  });

  // 체크리스트 삭제
  const deleteChecklistMutation = useMutation({
    mutationFn: api.deleteComplianceChecklist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance-status'] });
      toast.success('항목이 삭제되었습니다.');
    },
    onError: () => toast.error('항목 삭제에 실패했습니다.'),
  });

  // 초기 규칙 로드 (한 번만 실행)
  useEffect(() => {
    if (rules.length === 0 && !rulesLoading && !initRulesMutation.isPending) {
      initRulesMutation.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rulesLoading]);

  // Export data
  const exportData = useMemo(() => {
    if (!status) return [];
    return status.checklists.map(c => ({
      분류: CATEGORY_INFO[c.category as keyof typeof CATEGORY_INFO]?.label || c.category,
      항목: c.item,
      설명: c.description || '',
      우선순위: c.priority,
      완료여부: c.isCompleted ? '완료' : '미완료',
      완료일: c.completedAt ? format(new Date(c.completedAt), 'yyyy-MM-dd') : '',
    }));
  }, [status]);

  if (!currentCampaign) {
    return <Empty title="캠페인을 선택해주세요" description="선거법 준수 검증을 위해 먼저 캠페인을 선택해주세요." />;
  }

  if (statusLoading) {
    return <PageLoading />;
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      campaignId: currentCampaign.id,
      category: formData.get('category') as string,
      item: formData.get('item') as string,
      description: formData.get('description') as string || null,
      lawReference: formData.get('lawReference') as string || null,
      priority: formData.get('priority') as string,
      dueDate: formData.get('dueDate') as string || null,
    };

    if (editingItem) {
      updateChecklistMutation.mutate({ id: editingItem.id, data });
    } else {
      createChecklistMutation.mutate(data);
    }
  };

  const filteredChecklists = status?.checklists.filter(
    c => !selectedCategory || c.category === selectedCategory
  ) || [];

  const completionRate = status?.checklistStats
    ? Math.round((status.checklistStats.completed / status.checklistStats.total) * 100) || 0
    : 0;

  const pieData = status?.checklistStats
    ? [
        { name: '완료', value: status.checklistStats.completed, fill: '#10b981' },
        { name: '미완료', value: status.checklistStats.pending, fill: '#64748b' },
      ]
    : [];

  const formatCurrency = (amount: number) => {
    if (amount >= 100000000) return `${(amount / 100000000).toFixed(1)}억원`;
    if (amount >= 10000) return `${(amount / 10000).toFixed(0)}만원`;
    return `${amount.toLocaleString()}원`;
  };

  return (
    <div className="space-y-6" id="compliance-content">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Scale className="w-8 h-8 text-amber-400" />
            선거법 준수
          </h1>
          <p className="text-slate-400 mt-1">
            선거법 준수 상태를 점검하고 체크리스트를 관리하세요
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => refetchStatus()}
            className="btn-secondary flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            새로고침
          </button>
          <ExportDropdown
            data={exportData}
            filename={`선거법준수_${format(new Date(), 'yyyyMMdd')}`}
            printId="compliance-content"
            printTitle="선거법 준수 현황"
          />
        </div>
      </div>

      {/* 경고/위반 배너 */}
      {status && (status.violations.length > 0 || status.warnings.length > 0) && (
        <div className="space-y-3">
          {status.violations.map((v, i) => (
            <motion.div
              key={`violation-${i}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 flex items-start gap-4"
            >
              <XCircle className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-300">{v.rule.name}</h3>
                <p className="text-red-200 text-sm">{v.message}</p>
                {v.rule.lawReference && (
                  <p className="text-red-300/70 text-xs mt-1">관련 법조항: {v.rule.lawReference}</p>
                )}
              </div>
            </motion.div>
          ))}
          {status.warnings.map((w, i) => (
            <motion.div
              key={`warning-${i}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-amber-500/20 border border-amber-500/50 rounded-xl p-4 flex items-start gap-4"
            >
              <AlertTriangle className="w-6 h-6 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-amber-300">{w.rule.name}</h3>
                <p className="text-amber-200 text-sm">{w.message}</p>
                {w.rule.lawReference && (
                  <p className="text-amber-300/70 text-xs mt-1">관련 법조항: {w.rule.lawReference}</p>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* 탭 */}
      <div className="flex gap-2 border-b border-slate-700 pb-4">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            activeTab === 'overview'
              ? 'bg-amber-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-700'
          }`}
        >
          <Shield className="w-4 h-4 inline-block mr-2" />
          개요
        </button>
        <button
          onClick={() => setActiveTab('checklist')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            activeTab === 'checklist'
              ? 'bg-amber-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-700'
          }`}
        >
          <CheckCircle className="w-4 h-4 inline-block mr-2" />
          체크리스트 ({status?.checklistStats.completed || 0}/{status?.checklistStats.total || 0})
        </button>
        <button
          onClick={() => setActiveTab('rules')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            activeTab === 'rules'
              ? 'bg-amber-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-700'
          }`}
        >
          <FileText className="w-4 h-4 inline-block mr-2" />
          선거법 규칙 ({rules.length})
        </button>
      </div>

      {/* 개요 탭 */}
      {activeTab === 'overview' && !status && (
        <Card>
          <div className="text-center py-12">
            <Scale className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-white mb-2">데이터를 불러올 수 없습니다</h3>
            <p className="text-slate-400 mb-6">선거법 준수 현황을 확인하려면 새로고침하거나 체크리스트를 초기화하세요.</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => refetchStatus()} className="btn-secondary">
                새로고침
              </button>
              <button
                onClick={() => initChecklistMutation.mutate()}
                disabled={initChecklistMutation.isPending}
                className="btn-primary"
              >
                {initChecklistMutation.isPending ? '초기화 중...' : '체크리스트 초기화'}
              </button>
            </div>
          </div>
        </Card>
      )}

      {activeTab === 'overview' && status && (
        <div className="space-y-6">
          {/* 캠페인 현황 */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  status.campaign.daysToElection <= 0 ? 'bg-red-500' :
                  status.campaign.isCampaignPeriod ? 'bg-emerald-500' : 'bg-blue-500'
                }`}>
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-slate-400">선거일까지</p>
                  <p className="text-2xl font-bold text-white">
                    {status.campaign.daysToElection <= 0 ? '선거일' : `D-${status.campaign.daysToElection}`}
                  </p>
                </div>
              </div>
            </Card>

            <Card>
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  status.campaign.isCampaignPeriod ? 'bg-emerald-500' : 'bg-slate-600'
                }`}>
                  <Megaphone className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-slate-400">선거운동 기간</p>
                  <p className="text-lg font-bold text-white">
                    {status.campaign.isCampaignPeriod ? '진행 중' : '시작 전'}
                  </p>
                </div>
              </div>
            </Card>

            <Card>
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  status.budget.percentage && status.budget.percentage > 100 ? 'bg-red-500' :
                  status.budget.percentage && status.budget.percentage > 90 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}>
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-slate-400">예산 사용률</p>
                  <p className="text-2xl font-bold text-white">
                    {status.budget.percentage?.toFixed(1) || 0}%
                  </p>
                </div>
              </div>
            </Card>

            <Card>
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  completionRate >= 80 ? 'bg-emerald-500' :
                  completionRate >= 50 ? 'bg-amber-500' : 'bg-red-500'
                }`}>
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-slate-400">체크리스트</p>
                  <p className="text-2xl font-bold text-white">{completionRate}%</p>
                </div>
              </div>
            </Card>
          </div>

          {/* 예산 상세 */}
          {status.budget.budgetLimit && (
            <Card>
              <h2 className="text-lg font-semibold text-white mb-4">선거비용 현황</h2>
              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">지출액</span>
                  <span className="text-white font-medium">{formatCurrency(status.budget.totalSpent)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">법정 한도</span>
                  <span className="text-white font-medium">{formatCurrency(status.budget.budgetLimit)}</span>
                </div>
                <div className="h-4 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      (status.budget.percentage || 0) > 100 ? 'bg-red-500' :
                      (status.budget.percentage || 0) > 90 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(status.budget.percentage || 0, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>0%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>
              </div>
            </Card>
          )}

          {/* 체크리스트 요약 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <h2 className="text-lg font-semibold text-white mb-4">체크리스트 진행률</h2>
              <div className="flex items-center gap-8">
                <div className="w-40 h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={60}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span className="text-slate-300">완료: {status.checklistStats.completed}개</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-slate-500" />
                    <span className="text-slate-300">미완료: {status.checklistStats.pending}개</span>
                  </div>
                </div>
              </div>
            </Card>

            <Card>
              <h2 className="text-lg font-semibold text-white mb-4">분류별 현황</h2>
              <div className="space-y-3">
                {Object.keys(status.checklistStats.byCategory).length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-4">체크리스트가 없습니다</p>
                ) : (
                  Object.entries(status.checklistStats.byCategory).map(([cat, data]) => {
                    const info = CATEGORY_INFO[cat as keyof typeof CATEGORY_INFO];
                    const percent = data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0;
                    return (
                      <div key={cat} className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${info?.color || 'from-slate-500 to-slate-700'} flex items-center justify-center`}>
                          {info?.icon && <info.icon className="w-4 h-4 text-white" />}
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-white">{info?.label || cat}</span>
                            <span className="text-slate-400">{data.completed}/{data.total}</span>
                          </div>
                          <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* 체크리스트 탭 */}
      {activeTab === 'checklist' && (
        <div className="space-y-4">
          {/* 필터 및 액션 */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setSelectedCategory('')}
                className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                  !selectedCategory
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                전체
              </button>
              {Object.entries(CATEGORY_INFO).slice(0, 5).map(([key, info]) => (
                <button
                  key={key}
                  onClick={() => setSelectedCategory(key)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-all flex items-center gap-1 ${
                    selectedCategory === key
                      ? `bg-gradient-to-r ${info.color} text-white`
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  <info.icon className="w-3.5 h-3.5" />
                  {info.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => initChecklistMutation.mutate()}
                disabled={initChecklistMutation.isPending}
                className="btn-secondary flex items-center gap-2"
                title="기본 체크리스트 항목을 추가합니다"
              >
                <RefreshCw className={`w-4 h-4 ${initChecklistMutation.isPending ? 'animate-spin' : ''}`} />
                {(!status?.checklists || status.checklists.length === 0) ? '기본 체크리스트 생성' : '기본 항목 추가'}
              </button>
              <button
                onClick={() => {
                  setEditingItem(null);
                  setIsModalOpen(true);
                }}
                className="btn-primary flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                항목 추가
              </button>
            </div>
          </div>

          {/* 체크리스트 목록 */}
          <div className="space-y-2">
            {filteredChecklists.length === 0 ? (
              <Empty title="체크리스트가 없습니다" description="기본 체크리스트를 생성하거나 새 항목을 추가해보세요" />
            ) : (
              filteredChecklists.map((item, index) => {
                const catInfo = CATEGORY_INFO[item.category as keyof typeof CATEGORY_INFO];
                const CatIcon = catInfo?.icon || FileText;

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <Card className={`${item.isCompleted ? 'opacity-60' : ''}`}>
                      <div className="flex items-start gap-4">
                        <button
                          onClick={() => toggleChecklistMutation.mutate(item.id)}
                          className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${
                            item.isCompleted
                              ? 'bg-emerald-500 border-emerald-500'
                              : 'border-slate-500 hover:border-emerald-500'
                          }`}
                        >
                          {item.isCompleted && <CheckCircle className="w-4 h-4 text-white" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`px-2 py-0.5 text-xs rounded-full bg-gradient-to-r ${catInfo?.color || 'from-slate-500 to-slate-700'} text-white`}>
                              {catInfo?.label || item.category}
                            </span>
                            <span className={`px-2 py-0.5 text-xs rounded-full ${PRIORITY_COLORS[item.priority as keyof typeof PRIORITY_COLORS]} text-white`}>
                              {item.priority === 'critical' ? '긴급' : item.priority === 'high' ? '높음' : item.priority === 'medium' ? '보통' : '낮음'}
                            </span>
                          </div>
                          <h3 className={`font-medium ${item.isCompleted ? 'text-slate-400 line-through' : 'text-white'}`}>
                            {item.item}
                          </h3>
                          {item.description && (
                            <p className="text-sm text-slate-400 mt-1">{item.description}</p>
                          )}
                          {item.lawReference && (
                            <p className="text-xs text-slate-500 mt-1">📜 {item.lawReference}</p>
                          )}
                          {item.completedAt && (
                            <p className="text-xs text-emerald-400 mt-1">
                              ✓ {format(new Date(item.completedAt), 'yyyy.MM.dd HH:mm')} 완료
                            </p>
                          )}
                        </div>
                        <div className="flex gap-1 flex-shrink-0">
                          <button
                            onClick={() => {
                              setEditingItem(item);
                              setIsModalOpen(true);
                            }}
                            className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('이 항목을 삭제하시겠습니까?')) {
                                deleteChecklistMutation.mutate(item.id);
                              }
                            }}
                            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 규칙 탭 */}
      {activeTab === 'rules' && (
        <div className="space-y-4">
          {rules.length === 0 ? (
            <Empty title="규칙이 없습니다" description="선거법 규칙을 초기화해주세요">
              <button
                onClick={() => initRulesMutation.mutate()}
                disabled={initRulesMutation.isPending}
                className="btn-primary mt-4"
              >
                기본 규칙 생성
              </button>
            </Empty>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {rules.map((rule, index) => {
                const catInfo = CATEGORY_INFO[rule.category as keyof typeof CATEGORY_INFO];

                return (
                  <motion.div
                    key={rule.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <Card>
                      <div className="flex items-start gap-4">
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${catInfo?.color || 'from-slate-500 to-slate-700'} flex items-center justify-center flex-shrink-0`}>
                          {catInfo?.icon && <catInfo.icon className="w-5 h-5 text-white" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-white">{rule.name}</h3>
                            <span className={`px-2 py-0.5 text-xs rounded-full ${SEVERITY_COLORS[rule.severity as keyof typeof SEVERITY_COLORS]} text-white`}>
                              {rule.severity === 'critical' ? '중대' : rule.severity === 'warning' ? '주의' : '정보'}
                            </span>
                          </div>
                          <p className="text-sm text-slate-400">{rule.description}</p>
                          {rule.threshold && (
                            <p className="text-sm text-slate-300 mt-2">
                              <span className="text-slate-500">기준:</span>{' '}
                              {rule.unit === 'won' ? formatCurrency(rule.threshold) : 
                               rule.unit === 'day' ? `${rule.threshold}일` : rule.threshold}
                            </p>
                          )}
                          {rule.lawReference && (
                            <p className="text-xs text-slate-500 mt-2">📜 {rule.lawReference}</p>
                          )}
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 체크리스트 모달 */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        title={editingItem ? '체크리스트 수정' : '체크리스트 추가'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">분류 *</label>
            <select
              name="category"
              defaultValue={editingItem?.category || 'registration'}
              className="input-field"
              required
            >
              <option value="registration">등록/신고</option>
              <option value="finance">재정/회계</option>
              <option value="campaign">선거운동</option>
              <option value="publicity">홍보물</option>
              <option value="election_day">선거일</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">항목 *</label>
            <input
              type="text"
              name="item"
              defaultValue={editingItem?.item}
              className="input-field"
              placeholder="체크할 항목"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">설명</label>
            <textarea
              name="description"
              defaultValue={editingItem?.description || ''}
              className="input-field"
              rows={2}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">관련 법조항</label>
              <input
                type="text"
                name="lawReference"
                defaultValue={editingItem?.lawReference || ''}
                className="input-field"
                placeholder="예: 공직선거법 제00조"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">우선순위</label>
              <select
                name="priority"
                defaultValue={editingItem?.priority || 'medium'}
                className="input-field"
              >
                <option value="low">낮음</option>
                <option value="medium">보통</option>
                <option value="high">높음</option>
                <option value="critical">긴급</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">기한</label>
            <input
              type="date"
              name="dueDate"
              defaultValue={editingItem?.dueDate?.split('T')[0]}
              className="input-field"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingItem(null);
              }}
              className="flex-1 btn-secondary"
            >
              취소
            </button>
            <button type="submit" className="flex-1 btn-primary">
              {editingItem ? '수정' : '추가'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

