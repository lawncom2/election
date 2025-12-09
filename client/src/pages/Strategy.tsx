import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Target,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  Clock,
  AlertTriangle,
  Flag,
  TrendingUp,
  Users,
  MessageSquare,
  Lightbulb,
  Calendar,
  ChevronRight,
  FileText,
} from 'lucide-react';
import { format, differenceInDays, isPast, isFuture } from 'date-fns';
import { ko } from 'date-fns/locale';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import ExportDropdown from '../components/ExportDropdown';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { Strategy as StrategyType, Milestone } from '../types';

const STRATEGY_CATEGORIES = [
  { value: 'vision', label: '비전', icon: Lightbulb, color: 'from-amber-500 to-amber-700' },
  { value: 'positioning', label: '포지셔닝', icon: Target, color: 'from-blue-500 to-blue-700' },
  { value: 'messaging', label: '핵심 메시지', icon: MessageSquare, color: 'from-purple-500 to-purple-700' },
  { value: 'targeting', label: '타겟팅', icon: Users, color: 'from-emerald-500 to-emerald-700' },
  { value: 'tactics', label: '전술', icon: TrendingUp, color: 'from-red-500 to-red-700' },
];

const MILESTONE_CATEGORIES = [
  { value: 'preparation', label: '준비 단계', color: 'bg-blue-500' },
  { value: 'campaign', label: '캠페인 기간', color: 'bg-emerald-500' },
  { value: 'election', label: '선거일', color: 'bg-red-500' },
  { value: 'post', label: '선거 후', color: 'bg-slate-500' },
];

const STATUS_OPTIONS = [
  { value: 'draft', label: '초안', color: 'bg-slate-500' },
  { value: 'review', label: '검토중', color: 'bg-amber-500' },
  { value: 'approved', label: '승인', color: 'bg-emerald-500' },
];

const MILESTONE_STATUS = [
  { value: 'pending', label: '대기', color: 'bg-slate-500' },
  { value: 'in_progress', label: '진행중', color: 'bg-blue-500' },
  { value: 'completed', label: '완료', color: 'bg-emerald-500' },
  { value: 'delayed', label: '지연', color: 'bg-red-500' },
];

export default function Strategy() {
  const { currentCampaign } = useCampaign();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'strategy' | 'milestone'>('strategy');
  const [isStrategyModalOpen, setIsStrategyModalOpen] = useState(false);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState<StrategyType | null>(null);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  // Queries
  const { data: strategies = [], isLoading: strategiesLoading } = useQuery({
    queryKey: ['strategies', currentCampaign?.id],
    queryFn: () => currentCampaign ? api.getStrategies(currentCampaign.id) : [],
    enabled: !!currentCampaign,
  });

  const { data: milestones = [], isLoading: milestonesLoading } = useQuery({
    queryKey: ['milestones', currentCampaign?.id],
    queryFn: () => currentCampaign ? api.getMilestones(currentCampaign.id) : [],
    enabled: !!currentCampaign,
  });

  // Export data
  const exportData = useMemo(() => {
    if (activeTab === 'strategy') {
      return strategies.map(s => ({
        제목: s.title,
        분류: STRATEGY_CATEGORIES.find(c => c.value === s.category)?.label || s.category,
        상태: STATUS_OPTIONS.find(o => o.value === s.status)?.label || s.status,
        우선순위: s.priority,
        생성일: format(new Date(s.createdAt), 'yyyy-MM-dd'),
      }));
    }
    return milestones.map(m => ({
      제목: m.title,
      분류: MILESTONE_CATEGORIES.find(c => c.value === m.category)?.label || m.category,
      기한: format(new Date(m.dueDate), 'yyyy-MM-dd'),
      상태: MILESTONE_STATUS.find(s => s.value === m.status)?.label || m.status,
      진행률: `${m.progress}%`,
      담당자: m.assignedTo || '',
    }));
  }, [activeTab, strategies, milestones]);

  // Mutations
  const createStrategyMutation = useMutation({
    mutationFn: api.createStrategy,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategies'] });
      toast.success('전략이 추가되었습니다.');
      setIsStrategyModalOpen(false);
    },
    onError: () => toast.error('전략 추가에 실패했습니다.'),
  });

  const updateStrategyMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<StrategyType> }) =>
      api.updateStrategy(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategies'] });
      toast.success('전략이 수정되었습니다.');
      setIsStrategyModalOpen(false);
      setEditingStrategy(null);
    },
    onError: () => toast.error('전략 수정에 실패했습니다.'),
  });

  const deleteStrategyMutation = useMutation({
    mutationFn: api.deleteStrategy,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategies'] });
      toast.success('전략이 삭제되었습니다.');
    },
    onError: () => toast.error('전략 삭제에 실패했습니다.'),
  });

  const createMilestoneMutation = useMutation({
    mutationFn: api.createMilestone,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones'] });
      toast.success('마일스톤이 추가되었습니다.');
      setIsMilestoneModalOpen(false);
    },
    onError: () => toast.error('마일스톤 추가에 실패했습니다.'),
  });

  const updateMilestoneMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Milestone> }) =>
      api.updateMilestone(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones'] });
      toast.success('마일스톤이 수정되었습니다.');
      setIsMilestoneModalOpen(false);
      setEditingMilestone(null);
    },
    onError: () => toast.error('마일스톤 수정에 실패했습니다.'),
  });

  const deleteMilestoneMutation = useMutation({
    mutationFn: api.deleteMilestone,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones'] });
      toast.success('마일스톤이 삭제되었습니다.');
    },
    onError: () => toast.error('마일스톤 삭제에 실패했습니다.'),
  });

  if (!currentCampaign) {
    return <Empty title="캠페인을 선택해주세요" description="선거 기획을 위해 먼저 캠페인을 선택해주세요." />;
  }

  if (strategiesLoading || milestonesLoading) {
    return <PageLoading />;
  }

  const handleStrategySubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      campaignId: currentCampaign.id,
      title: formData.get('title') as string,
      category: formData.get('category') as string,
      content: formData.get('content') as string,
      priority: parseInt(formData.get('priority') as string) || 0,
      status: formData.get('status') as string,
    };

    if (editingStrategy) {
      updateStrategyMutation.mutate({ id: editingStrategy.id, data });
    } else {
      createStrategyMutation.mutate(data);
    }
  };

  const handleMilestoneSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      campaignId: currentCampaign.id,
      title: formData.get('title') as string,
      description: formData.get('description') as string || null,
      dueDate: formData.get('dueDate') as string,
      category: formData.get('category') as string,
      status: formData.get('status') as string,
      progress: parseInt(formData.get('progress') as string) || 0,
      assignedTo: formData.get('assignedTo') as string || null,
      priority: formData.get('priority') as string,
    };

    if (editingMilestone) {
      updateMilestoneMutation.mutate({ id: editingMilestone.id, data });
    } else {
      createMilestoneMutation.mutate(data);
    }
  };

  const filteredStrategies = selectedCategory
    ? strategies.filter(s => s.category === selectedCategory)
    : strategies;

  const upcomingMilestones = milestones.filter(m => 
    m.status !== 'completed' && isFuture(new Date(m.dueDate))
  ).slice(0, 5);

  const overdueMilestones = milestones.filter(m =>
    m.status !== 'completed' && isPast(new Date(m.dueDate))
  );

  return (
    <div className="space-y-6" id="strategy-content">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Target className="w-8 h-8 text-blue-400" />
            선거 기획
          </h1>
          <p className="text-slate-400 mt-1">
            캠페인 전략과 마일스톤을 체계적으로 관리하세요
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ExportDropdown
            data={exportData}
            filename={`선거기획_${format(new Date(), 'yyyyMMdd')}`}
            printId="strategy-content"
            printTitle="선거 기획 보고서"
          />
          <button
            onClick={() => {
              if (activeTab === 'strategy') {
                setEditingStrategy(null);
                setIsStrategyModalOpen(true);
              } else {
                setEditingMilestone(null);
                setIsMilestoneModalOpen(true);
              }
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            {activeTab === 'strategy' ? '전략 추가' : '마일스톤 추가'}
          </button>
        </div>
      </div>

      {/* 탭 */}
      <div className="flex gap-2 border-b border-slate-700 pb-4">
        <button
          onClick={() => setActiveTab('strategy')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            activeTab === 'strategy'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-700'
          }`}
        >
          <FileText className="w-4 h-4 inline-block mr-2" />
          전략 문서 ({strategies.length})
        </button>
        <button
          onClick={() => setActiveTab('milestone')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            activeTab === 'milestone'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-700'
          }`}
        >
          <Flag className="w-4 h-4 inline-block mr-2" />
          마일스톤 ({milestones.length})
        </button>
      </div>

      {/* 전략 탭 */}
      {activeTab === 'strategy' && (
        <>
          {/* 카테고리 필터 */}
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setSelectedCategory('')}
              className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                !selectedCategory
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              전체
            </button>
            {STRATEGY_CATEGORIES.map(cat => (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`px-3 py-1.5 rounded-lg text-sm transition-all flex items-center gap-1 ${
                  selectedCategory === cat.value
                    ? `bg-gradient-to-r ${cat.color} text-white`
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                <cat.icon className="w-3.5 h-3.5" />
                {cat.label}
              </button>
            ))}
          </div>

          {/* 전략 목록 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredStrategies.length === 0 ? (
              <div className="col-span-2">
                <Empty title="전략 문서가 없습니다" description="새 전략을 추가해보세요" />
              </div>
            ) : (
              filteredStrategies.map(strategy => {
                const category = STRATEGY_CATEGORIES.find(c => c.value === strategy.category);
                const status = STATUS_OPTIONS.find(s => s.value === strategy.status);
                const CategoryIcon = category?.icon || FileText;

                return (
                  <motion.div
                    key={strategy.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card className="h-full">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${category?.color || 'from-slate-500 to-slate-700'} flex items-center justify-center`}>
                            <CategoryIcon className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-white">{strategy.title}</h3>
                            <p className="text-xs text-slate-400">{category?.label}</p>
                          </div>
                        </div>
                        <span className={`px-2 py-1 text-xs rounded-full ${status?.color} text-white`}>
                          {status?.label}
                        </span>
                      </div>
                      <p className="text-sm text-slate-300 line-clamp-3 mb-4">
                        {strategy.content}
                      </p>
                      <div className="flex items-center justify-between pt-4 border-t border-slate-700">
                        <span className="text-xs text-slate-500">
                          {format(new Date(strategy.updatedAt), 'yyyy.MM.dd HH:mm')}
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setEditingStrategy(strategy);
                              setIsStrategyModalOpen(true);
                            }}
                            className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('이 전략을 삭제하시겠습니까?')) {
                                deleteStrategyMutation.mutate(strategy.id);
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
        </>
      )}

      {/* 마일스톤 탭 */}
      {activeTab === 'milestone' && (
        <>
          {/* 경고 배너 */}
          {overdueMilestones.length > 0 && (
            <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <span className="text-red-300">
                {overdueMilestones.length}개의 마일스톤이 기한을 초과했습니다.
              </span>
            </div>
          )}

          {/* 마일스톤 타임라인 */}
          <div className="space-y-4">
            {milestones.length === 0 ? (
              <Empty title="마일스톤이 없습니다" description="새 마일스톤을 추가해보세요" />
            ) : (
              milestones.map((milestone, index) => {
                const category = MILESTONE_CATEGORIES.find(c => c.value === milestone.category);
                const status = MILESTONE_STATUS.find(s => s.value === milestone.status);
                const daysLeft = differenceInDays(new Date(milestone.dueDate), new Date());
                const isOverdue = isPast(new Date(milestone.dueDate)) && milestone.status !== 'completed';

                return (
                  <motion.div
                    key={milestone.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card className={isOverdue ? 'border-red-500/50' : ''}>
                      <div className="flex items-start gap-4">
                        <div className={`w-3 h-3 rounded-full mt-1.5 ${category?.color || 'bg-slate-500'}`} />
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h3 className="font-semibold text-white">{milestone.title}</h3>
                              <p className="text-sm text-slate-400">{milestone.description}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-1 text-xs rounded-full ${status?.color} text-white`}>
                                {status?.label}
                              </span>
                              {isOverdue && (
                                <span className="px-2 py-1 text-xs rounded-full bg-red-500 text-white">
                                  지연
                                </span>
                              )}
                            </div>
                          </div>
                          
                          {/* 진행률 바 */}
                          <div className="mb-3">
                            <div className="flex justify-between text-xs text-slate-400 mb-1">
                              <span>진행률</span>
                              <span>{milestone.progress}%</span>
                            </div>
                            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all ${
                                  milestone.progress >= 100 ? 'bg-emerald-500' :
                                  milestone.progress >= 50 ? 'bg-blue-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${Math.min(milestone.progress, 100)}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4 text-xs text-slate-400">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {format(new Date(milestone.dueDate), 'yyyy.MM.dd')}
                              </span>
                              {milestone.assignedTo && (
                                <span className="flex items-center gap-1">
                                  <Users className="w-3.5 h-3.5" />
                                  {milestone.assignedTo}
                                </span>
                              )}
                              <span className={isOverdue ? 'text-red-400' : daysLeft <= 7 ? 'text-amber-400' : ''}>
                                {isOverdue ? `${Math.abs(daysLeft)}일 초과` : `D-${daysLeft}`}
                              </span>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setEditingMilestone(milestone);
                                  setIsMilestoneModalOpen(true);
                                }}
                                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  if (confirm('이 마일스톤을 삭제하시겠습니까?')) {
                                    deleteMilestoneMutation.mutate(milestone.id);
                                  }
                                }}
                                className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* 전략 모달 */}
      <Modal
        isOpen={isStrategyModalOpen}
        onClose={() => {
          setIsStrategyModalOpen(false);
          setEditingStrategy(null);
        }}
        title={editingStrategy ? '전략 수정' : '새 전략 추가'}
      >
        <form onSubmit={handleStrategySubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">제목</label>
            <input
              type="text"
              name="title"
              defaultValue={editingStrategy?.title}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">분류</label>
            <select
              name="category"
              defaultValue={editingStrategy?.category || 'vision'}
              className="input-field"
              required
            >
              {STRATEGY_CATEGORIES.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">내용</label>
            <textarea
              name="content"
              defaultValue={editingStrategy?.content}
              className="input-field min-h-[200px]"
              placeholder="전략 내용을 작성하세요 (마크다운 지원)"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">우선순위</label>
              <input
                type="number"
                name="priority"
                defaultValue={editingStrategy?.priority || 0}
                className="input-field"
                min="0"
                max="100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">상태</label>
              <select
                name="status"
                defaultValue={editingStrategy?.status || 'draft'}
                className="input-field"
              >
                {STATUS_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsStrategyModalOpen(false);
                setEditingStrategy(null);
              }}
              className="flex-1 btn-secondary"
            >
              취소
            </button>
            <button type="submit" className="flex-1 btn-primary">
              {editingStrategy ? '수정' : '추가'}
            </button>
          </div>
        </form>
      </Modal>

      {/* 마일스톤 모달 */}
      <Modal
        isOpen={isMilestoneModalOpen}
        onClose={() => {
          setIsMilestoneModalOpen(false);
          setEditingMilestone(null);
        }}
        title={editingMilestone ? '마일스톤 수정' : '새 마일스톤 추가'}
      >
        <form onSubmit={handleMilestoneSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">제목</label>
            <input
              type="text"
              name="title"
              defaultValue={editingMilestone?.title}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">설명</label>
            <textarea
              name="description"
              defaultValue={editingMilestone?.description || ''}
              className="input-field"
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">기한</label>
              <input
                type="date"
                name="dueDate"
                defaultValue={editingMilestone?.dueDate?.split('T')[0]}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">분류</label>
              <select
                name="category"
                defaultValue={editingMilestone?.category || 'preparation'}
                className="input-field"
              >
                {MILESTONE_CATEGORIES.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">상태</label>
              <select
                name="status"
                defaultValue={editingMilestone?.status || 'pending'}
                className="input-field"
              >
                {MILESTONE_STATUS.map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">진행률 (%)</label>
              <input
                type="number"
                name="progress"
                defaultValue={editingMilestone?.progress || 0}
                className="input-field"
                min="0"
                max="100"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">담당자</label>
              <input
                type="text"
                name="assignedTo"
                defaultValue={editingMilestone?.assignedTo || ''}
                className="input-field"
                placeholder="담당자 이름"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">우선순위</label>
              <select
                name="priority"
                defaultValue={editingMilestone?.priority || 'medium'}
                className="input-field"
              >
                <option value="low">낮음</option>
                <option value="medium">보통</option>
                <option value="high">높음</option>
                <option value="critical">긴급</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsMilestoneModalOpen(false);
                setEditingMilestone(null);
              }}
              className="flex-1 btn-secondary"
            >
              취소
            </button>
            <button type="submit" className="flex-1 btn-primary">
              {editingMilestone ? '수정' : '추가'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

