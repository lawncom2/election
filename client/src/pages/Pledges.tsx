import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Plus,
  Search,
  Edit2,
  Trash2,
  Filter,
  Eye,
  EyeOff,
  Star,
  Tag,
  Users,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import ExportDropdown from '../components/ExportDropdown';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { Pledge } from '../types';

const PLEDGE_CATEGORIES = [
  '경제',
  '복지',
  '교육',
  '환경',
  '문화',
  '안전',
  '교통',
  '주거',
  '청년',
  '노인',
  '여성',
  '기타',
];

const CATEGORY_COLORS: Record<string, string> = {
  경제: 'from-blue-500 to-blue-700',
  복지: 'from-pink-500 to-pink-700',
  교육: 'from-amber-500 to-amber-700',
  환경: 'from-emerald-500 to-emerald-700',
  문화: 'from-purple-500 to-purple-700',
  안전: 'from-red-500 to-red-700',
  교통: 'from-cyan-500 to-cyan-700',
  주거: 'from-orange-500 to-orange-700',
  청년: 'from-indigo-500 to-indigo-700',
  노인: 'from-teal-500 to-teal-700',
  여성: 'from-rose-500 to-rose-700',
  기타: 'from-slate-500 to-slate-700',
};

export default function Pledges() {
  const { currentCampaign } = useCampaign();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPledge, setEditingPledge] = useState<Pledge | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'draft' | 'published'>('all');
  const [expandedPledge, setExpandedPledge] = useState<string | null>(null);

  const { data: pledges = [], isLoading } = useQuery({
    queryKey: ['pledges', currentCampaign?.id],
    queryFn: () => (currentCampaign ? api.getPledges(currentCampaign.id) : []),
    enabled: !!currentCampaign,
  });

  const createMutation = useMutation({
    mutationFn: api.createPledge,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pledges'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('공약이 추가되었습니다.');
      setIsModalOpen(false);
    },
    onError: () => toast.error('공약 추가에 실패했습니다.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Pledge> }) =>
      api.updatePledge(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pledges'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('공약이 수정되었습니다.');
      setIsModalOpen(false);
      setEditingPledge(null);
    },
    onError: () => toast.error('공약 수정에 실패했습니다.'),
  });

  const deleteMutation = useMutation({
    mutationFn: api.deletePledge,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pledges'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('공약이 삭제되었습니다.');
    },
    onError: () => toast.error('공약 삭제에 실패했습니다.'),
  });

  // 내보내기용 데이터 (Hooks 규칙 준수를 위해 조건부 return 전에 선언)
  const exportData = useMemo(() => pledges.map(p => ({
    제목: p.title,
    분야: p.category,
    요약: p.summary,
    상세내용: p.details || '',
    대상: p.targetGroup || '',
    우선순위: p.priority,
    상태: p.status === 'published' ? '발표' : '초안',
  })), [pledges]);

  if (!currentCampaign) {
    return (
      <Empty
        title="캠페인을 선택해주세요"
        description="공약 관리를 위해 먼저 캠페인을 선택해주세요."
      />
    );
  }

  if (isLoading) {
    return <PageLoading />;
  }

  const categories = Array.from(new Set(pledges.map((p) => p.category)));
  const filteredPledges = pledges.filter((pledge) => {
    const matchesSearch =
      pledge.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pledge.summary.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !filterCategory || pledge.category === filterCategory;
    const matchesStatus = filterStatus === 'all' || pledge.status === filterStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const publishedCount = pledges.filter((p) => p.status === 'published').length;
  const categoryStats = categories.map((cat) => ({
    category: cat,
    count: pledges.filter((p) => p.category === cat).length,
    published: pledges.filter((p) => p.category === cat && p.status === 'published').length,
  }));

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      campaignId: currentCampaign.id,
      title: formData.get('title') as string,
      category: formData.get('category') as string,
      summary: formData.get('summary') as string,
      details: (formData.get('details') as string) || null,
      targetGroup: (formData.get('targetGroup') as string) || null,
      priority: parseInt(formData.get('priority') as string) || 0,
      status: (formData.get('status') as string) as 'draft' | 'published',
    };

    if (editingPledge) {
      updateMutation.mutate({ id: editingPledge.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const openEditModal = (pledge: Pledge) => {
    setEditingPledge(pledge);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('이 공약을 삭제하시겠습니까?')) {
      deleteMutation.mutate(id);
    }
  };

  const toggleStatus = (pledge: Pledge) => {
    const newStatus = pledge.status === 'published' ? 'draft' : 'published';
    updateMutation.mutate({
      id: pledge.id,
      data: { status: newStatus },
    });
  };

  return (
    <div className="space-y-8" id="pledges-content">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <FileText className="w-8 h-8 text-blue-400" />
            공약 관리
          </h1>
          <p className="text-slate-400 mt-1">후보자의 핵심 공약을 체계적으로 관리하세요 · 총 {pledges.length}개</p>
        </div>
        <div className="flex items-center gap-3">
          <ExportDropdown
            data={exportData}
            filename={`공약목록_${format(new Date(), 'yyyyMMdd')}`}
            printId="pledges-content"
            printTitle="공약 목록"
          />
          <button
            onClick={() => {
              setEditingPledge(null);
              setIsModalOpen(true);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            공약 추가
          </button>
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">전체 공약</p>
              <p className="text-2xl font-bold text-white">{pledges.length}개</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center">
              <Eye className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">발표된 공약</p>
              <p className="text-2xl font-bold text-emerald-400">{publishedCount}개</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
              <EyeOff className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">초안</p>
              <p className="text-2xl font-bold text-amber-400">{pledges.length - publishedCount}개</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
              <Tag className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">분야</p>
              <p className="text-2xl font-bold text-white">{categories.length}개</p>
            </div>
          </div>
        </Card>
      </div>

      {/* 카테고리별 현황 */}
      {categoryStats.length > 0 && (
        <Card>
          <h2 className="text-lg font-semibold text-white mb-4">분야별 공약 현황</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {categoryStats.map(({ category, count, published }) => (
              <div
                key={category}
                className={`p-4 rounded-xl bg-gradient-to-br ${
                  CATEGORY_COLORS[category] || CATEGORY_COLORS['기타']
                } relative overflow-hidden`}
              >
                <div className="relative z-10">
                  <p className="text-white/80 text-sm">{category}</p>
                  <p className="text-2xl font-bold text-white">{count}개</p>
                  <p className="text-white/60 text-xs mt-1">{published}개 발표</p>
                </div>
                <div className="absolute bottom-0 right-0 w-20 h-20 bg-white/10 rounded-full -mb-10 -mr-10" />
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 필터 및 검색 */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="공약 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-12"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-slate-400" />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="select-field w-32"
          >
            <option value="">전체 분야</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | 'draft' | 'published')}
            className="select-field w-32"
          >
            <option value="all">전체 상태</option>
            <option value="published">발표됨</option>
            <option value="draft">초안</option>
          </select>
        </div>
      </div>

      {/* 공약 목록 */}
      {filteredPledges.length === 0 ? (
        <Empty
          title="등록된 공약이 없습니다"
          description="새 공약을 추가하여 캠페인의 비전을 알리세요."
        />
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {filteredPledges
              .sort((a, b) => b.priority - a.priority)
              .map((pledge, index) => {
                const isExpanded = expandedPledge === pledge.id;
                return (
                  <motion.div
                    key={pledge.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card hover className="cursor-default overflow-hidden">
                      <div className="flex items-start gap-4">
                        {/* 우선순위 표시 */}
                        <div className="flex flex-col items-center">
                          <div
                            className={`w-10 h-10 rounded-xl bg-gradient-to-br ${
                              CATEGORY_COLORS[pledge.category] || CATEGORY_COLORS['기타']
                            } flex items-center justify-center`}
                          >
                            {pledge.priority > 0 ? (
                              <span className="text-white font-bold">{pledge.priority}</span>
                            ) : (
                              <FileText className="w-5 h-5 text-white" />
                            )}
                          </div>
                          {pledge.priority > 0 && (
                            <div className="flex mt-1">
                              {Array.from({ length: Math.min(pledge.priority, 3) }).map((_, i) => (
                                <Star
                                  key={i}
                                  className="w-3 h-3 text-amber-400 fill-amber-400"
                                />
                              ))}
                            </div>
                          )}
                        </div>

                        {/* 메인 컨텐츠 */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span
                                  className={`px-2 py-0.5 text-xs font-medium rounded ${
                                    pledge.status === 'published'
                                      ? 'bg-emerald-500/20 text-emerald-400'
                                      : 'bg-amber-500/20 text-amber-400'
                                  }`}
                                >
                                  {pledge.status === 'published' ? '발표됨' : '초안'}
                                </span>
                                <span className="text-xs text-slate-500">{pledge.category}</span>
                              </div>
                              <h3 className="text-lg font-semibold text-white mb-2">
                                {pledge.title}
                              </h3>
                              <p className="text-slate-400 text-sm leading-relaxed">
                                {pledge.summary}
                              </p>
                              {pledge.targetGroup && (
                                <div className="flex items-center gap-2 mt-2">
                                  <Users className="w-4 h-4 text-slate-500" />
                                  <span className="text-xs text-slate-500">
                                    대상: {pledge.targetGroup}
                                  </span>
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => toggleStatus(pledge)}
                                className={`p-2 rounded-lg transition-colors ${
                                  pledge.status === 'published'
                                    ? 'text-emerald-400 hover:bg-emerald-500/20'
                                    : 'text-slate-400 hover:bg-slate-700'
                                }`}
                                title={
                                  pledge.status === 'published' ? '초안으로 변경' : '발표하기'
                                }
                              >
                                {pledge.status === 'published' ? (
                                  <Eye className="w-5 h-5" />
                                ) : (
                                  <EyeOff className="w-5 h-5" />
                                )}
                              </button>
                              <button
                                onClick={() => openEditModal(pledge)}
                                className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-700 rounded-lg"
                              >
                                <Edit2 className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() => handleDelete(pledge.id)}
                                className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-lg"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </div>
                          </div>

                          {/* 상세 내용 */}
                          {pledge.details && (
                            <div className="mt-4">
                              <button
                                onClick={() =>
                                  setExpandedPledge(isExpanded ? null : pledge.id)
                                }
                                className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronUp className="w-4 h-4" />
                                    상세 내용 접기
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="w-4 h-4" />
                                    상세 내용 보기
                                  </>
                                )}
                              </button>
                              <AnimatePresence>
                                {isExpanded && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="overflow-hidden"
                                  >
                                    <div className="mt-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700">
                                      <p className="text-slate-300 text-sm whitespace-pre-wrap">
                                        {pledge.details}
                                      </p>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
          </AnimatePresence>
        </div>
      )}

      {/* 공약 추가/수정 모달 */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPledge(null);
        }}
        title={editingPledge ? '공약 수정' : '새 공약 추가'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">분야 *</label>
              <select
                name="category"
                defaultValue={editingPledge?.category || ''}
                className="select-field"
                required
              >
                <option value="">선택하세요</option>
                {PLEDGE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">상태</label>
              <select
                name="status"
                defaultValue={editingPledge?.status || 'draft'}
                className="select-field"
              >
                <option value="draft">초안</option>
                <option value="published">발표</option>
              </select>
            </div>
          </div>

          <div>
            <label className="input-label">공약 제목 *</label>
            <input
              type="text"
              name="title"
              defaultValue={editingPledge?.title}
              placeholder="예: 청년 일자리 10만개 창출"
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="input-label">요약 *</label>
            <textarea
              name="summary"
              defaultValue={editingPledge?.summary}
              placeholder="공약의 핵심 내용을 간략하게 설명하세요"
              className="input-field h-24 resize-none"
              required
            />
          </div>

          <div>
            <label className="input-label">상세 내용</label>
            <textarea
              name="details"
              defaultValue={editingPledge?.details || ''}
              placeholder="공약의 상세 내용, 실행 계획, 예상 효과 등을 작성하세요"
              className="input-field h-40 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">대상 그룹</label>
              <input
                type="text"
                name="targetGroup"
                defaultValue={editingPledge?.targetGroup || ''}
                placeholder="예: 20-30대 청년"
                className="input-field"
              />
            </div>
            <div>
              <label className="input-label">우선순위 (0-10)</label>
              <input
                type="number"
                name="priority"
                defaultValue={editingPledge?.priority || 0}
                min={0}
                max={10}
                className="input-field"
              />
              <p className="text-xs text-slate-500 mt-1">숫자가 높을수록 상단에 표시됩니다</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingPledge(null);
              }}
              className="btn-secondary"
            >
              취소
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {createMutation.isPending || updateMutation.isPending
                ? '저장 중...'
                : editingPledge
                ? '수정'
                : '추가'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}




