import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wallet,
  Plus,
  Search,
  Edit2,
  Trash2,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  PiggyBank,
  Receipt,
  Filter,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  Area,
  AreaChart,
} from 'recharts';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import ExportDropdown from '../components/ExportDropdown';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { Budget as BudgetType } from '../types';
import { format } from 'date-fns';

const BUDGET_CATEGORIES = [
  '인건비',
  '홍보비',
  '행사비',
  '사무실비',
  '차량비',
  '인쇄비',
  '통신비',
  '기타',
];
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

export default function Budget() {
  const { currentCampaign } = useCampaign();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetType | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  const { data: budgets = [], isLoading } = useQuery({
    queryKey: ['budgets', currentCampaign?.id],
    queryFn: () => (currentCampaign ? api.getBudgets(currentCampaign.id) : []),
    enabled: !!currentCampaign,
  });

  const { data: summary } = useQuery({
    queryKey: ['budget-summary', currentCampaign?.id],
    queryFn: () => (currentCampaign ? api.getBudgetSummary(currentCampaign.id) : null),
    enabled: !!currentCampaign,
  });

  const createMutation = useMutation({
    mutationFn: api.createBudget,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budget-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('예산 항목이 추가되었습니다.');
      setIsModalOpen(false);
    },
    onError: () => toast.error('예산 추가에 실패했습니다.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<BudgetType> }) =>
      api.updateBudget(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budget-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('예산이 수정되었습니다.');
      setIsModalOpen(false);
      setEditingBudget(null);
    },
    onError: () => toast.error('예산 수정에 실패했습니다.'),
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteBudget,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budget-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('예산이 삭제되었습니다.');
    },
    onError: () => toast.error('예산 삭제에 실패했습니다.'),
  });

  // 내보내기용 데이터 (Hooks 규칙 준수를 위해 조건부 return 전에 선언)
  const exportData = useMemo(() => budgets.map(b => ({
    카테고리: b.category,
    항목: b.item,
    계획금액: b.planned,
    집행금액: b.spent,
    잔여금액: b.planned - b.spent,
    집행률: b.planned > 0 ? `${((b.spent / b.planned) * 100).toFixed(1)}%` : '0%',
    날짜: b.date ? format(new Date(b.date), 'yyyy-MM-dd') : '',
    설명: b.description || '',
  })), [budgets]);

  // 예산 경고 계산
  const budgetAlerts = useMemo(() => {
    const overBudget = budgets.filter(b => b.spent > b.planned);
    const nearLimit = budgets.filter(b => {
      const util = b.planned > 0 ? (b.spent / b.planned) * 100 : 0;
      return util >= 80 && util < 100;
    });
    return { overBudget, nearLimit };
  }, [budgets]);

  if (!currentCampaign) {
    return (
      <Empty
        title="캠페인을 선택해주세요"
        description="예산 관리를 위해 먼저 캠페인을 선택해주세요."
      />
    );
  }

  if (isLoading) {
    return <PageLoading />;
  }

  const categories = Array.from(new Set(budgets.map((b) => b.category)));
  const filteredBudgets = budgets.filter((budget) => {
    const matchesSearch =
      budget.item.toLowerCase().includes(searchTerm.toLowerCase()) ||
      budget.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !filterCategory || budget.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const formatMoney = (amount: number) => {
    if (amount >= 100000000) {
      return `${(amount / 100000000).toFixed(1)}억`;
    }
    if (amount >= 10000) {
      return `${(amount / 10000).toFixed(0)}만`;
    }
    return amount.toLocaleString();
  };

  const getUtilizationColor = (rate: number) => {
    if (rate >= 100) return 'text-red-400';
    if (rate >= 80) return 'text-amber-400';
    return 'text-emerald-400';
  };

  const getUtilizationBgColor = (rate: number) => {
    if (rate >= 100) return 'bg-red-500';
    if (rate >= 80) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      campaignId: currentCampaign.id,
      category: formData.get('category') as string,
      item: formData.get('item') as string,
      planned: parseInt(formData.get('planned') as string),
      spent: parseInt(formData.get('spent') as string) || 0,
      description: (formData.get('description') as string) || null,
      date: (formData.get('date') as string) || null,
    };

    if (editingBudget) {
      updateMutation.mutate({ id: editingBudget.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const openEditModal = (budget: BudgetType) => {
    setEditingBudget(budget);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('이 예산 항목을 삭제하시겠습니까?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-8" id="budget-content">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Wallet className="w-8 h-8 text-amber-400" />
            예산 관리
          </h1>
          <p className="text-slate-400 mt-1">캠페인 예산을 체계적으로 관리하세요 · 총 {budgets.length}개 항목</p>
        </div>
        <div className="flex items-center gap-3">
          <ExportDropdown
            data={exportData}
            filename={`예산관리_${format(new Date(), 'yyyyMMdd')}`}
            printId="budget-content"
            printTitle="예산 관리 보고서"
          />
          <button
            onClick={() => {
              setEditingBudget(null);
              setIsModalOpen(true);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            예산 추가
          </button>
        </div>
      </div>

      {/* 예산 경고 */}
      {(budgetAlerts.overBudget.length > 0 || budgetAlerts.nearLimit.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgetAlerts.overBudget.length > 0 && (
            <Card className="border-red-500/50 bg-red-500/5">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-6 h-6 text-red-400" />
                <div>
                  <p className="font-semibold text-red-400">예산 초과 항목</p>
                  <p className="text-sm text-slate-400">{budgetAlerts.overBudget.map(b => b.item).join(', ')}</p>
                </div>
              </div>
            </Card>
          )}
          {budgetAlerts.nearLimit.length > 0 && (
            <Card className="border-amber-500/50 bg-amber-500/5">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-6 h-6 text-amber-400" />
                <div>
                  <p className="font-semibold text-amber-400">집행률 80% 이상</p>
                  <p className="text-sm text-slate-400">{budgetAlerts.nearLimit.map(b => b.item).join(', ')}</p>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* 예산 요약 카드 */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
                <PiggyBank className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">총 예산</p>
                <p className="text-2xl font-bold text-white">{formatMoney(summary.totalPlanned)}원</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center">
                <Receipt className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">집행 금액</p>
                <p className="text-2xl font-bold text-white">{formatMoney(summary.totalSpent)}원</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">잔여 예산</p>
                <p className="text-2xl font-bold text-white">{formatMoney(summary.remaining)}원</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-4">
              <div
                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${
                  summary.utilizationRate >= 100
                    ? 'from-red-500 to-red-700'
                    : summary.utilizationRate >= 80
                    ? 'from-amber-500 to-amber-700'
                    : 'from-emerald-500 to-emerald-700'
                } flex items-center justify-center`}
              >
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">집행률</p>
                <p className={`text-2xl font-bold ${getUtilizationColor(summary.utilizationRate)}`}>
                  {summary.utilizationRate.toFixed(1)}%
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* 차트 섹션 */}
      {summary && summary.byCategory.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 카테고리별 예산 */}
          <Card>
            <h2 className="text-lg font-semibold text-white mb-6">카테고리별 예산 현황</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={summary.byCategory} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                <XAxis
                  type="number"
                  stroke="#94a3b8"
                  fontSize={12}
                  tickFormatter={(v) => formatMoney(v)}
                />
                <YAxis type="category" dataKey="category" stroke="#94a3b8" fontSize={12} width={80} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number) => `${value.toLocaleString()}원`}
                />
                <Bar dataKey="planned" fill="#475569" name="계획" radius={[0, 4, 4, 0]} />
                <Bar dataKey="spent" fill="#3b82f6" name="집행" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* 파이 차트 */}
          <Card>
            <h2 className="text-lg font-semibold text-white mb-6">예산 배분 비율</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={summary.byCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="planned"
                  nameKey="category"
                >
                  {summary.byCategory.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number) => `${value.toLocaleString()}원`}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px' }}
                  formatter={(value) => <span className="text-slate-300">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}

      {/* 카테고리별 진행률 */}
      {summary && summary.byCategory.length > 0 && (
        <Card>
          <h2 className="text-lg font-semibold text-white mb-6">카테고리별 집행률</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {summary.byCategory.map((cat, index) => (
              <div key={cat.category} className="bg-slate-800/50 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="text-sm font-medium text-white">{cat.category}</span>
                  </div>
                  <span className={`text-sm font-bold ${getUtilizationColor(cat.utilizationRate)}`}>
                    {cat.utilizationRate.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(cat.utilizationRate, 100)}%` }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    className={`h-full rounded-full ${getUtilizationBgColor(cat.utilizationRate)}`}
                  />
                </div>
                <div className="flex justify-between mt-2 text-xs text-slate-400">
                  <span>{formatMoney(cat.spent)}원</span>
                  <span>{formatMoney(cat.planned)}원</span>
                </div>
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
            placeholder="항목 검색..."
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
            className="select-field w-40"
          >
            <option value="">전체 카테고리</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 예산 목록 */}
      {filteredBudgets.length === 0 ? (
        <Empty
          title="예산 항목이 없습니다"
          description="새 예산 항목을 추가하여 관리를 시작하세요."
        />
      ) : (
        <div className="table-container">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left">카테고리</th>
                <th className="table-cell text-left">항목</th>
                <th className="table-cell text-right">계획 금액</th>
                <th className="table-cell text-right">집행 금액</th>
                <th className="table-cell text-right">잔여</th>
                <th className="table-cell text-center">집행률</th>
                <th className="table-cell text-center">관리</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {filteredBudgets.map((budget, index) => {
                  const utilization =
                    budget.planned > 0 ? (budget.spent / budget.planned) * 100 : 0;
                  const remaining = budget.planned - budget.spent;

                  return (
                    <motion.tr
                      key={budget.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="table-row"
                    >
                      <td className="table-cell">
                        <span className="badge badge-info">{budget.category}</span>
                      </td>
                      <td className="table-cell">
                        <div>
                          <p className="font-medium text-white">{budget.item}</p>
                          {budget.description && (
                            <p className="text-xs text-slate-500 truncate max-w-[200px]">
                              {budget.description}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="table-cell text-right">
                        <span className="font-semibold text-white">
                          {budget.planned.toLocaleString()}원
                        </span>
                      </td>
                      <td className="table-cell text-right">
                        <span className="font-semibold text-blue-400">
                          {budget.spent.toLocaleString()}원
                        </span>
                      </td>
                      <td className="table-cell text-right">
                        <span
                          className={`font-semibold ${
                            remaining < 0 ? 'text-red-400' : 'text-emerald-400'
                          }`}
                        >
                          {remaining.toLocaleString()}원
                        </span>
                      </td>
                      <td className="table-cell text-center">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${getUtilizationBgColor(utilization)}`}
                              style={{ width: `${Math.min(utilization, 100)}%` }}
                            />
                          </div>
                          <span className={`text-sm font-semibold ${getUtilizationColor(utilization)}`}>
                            {utilization.toFixed(0)}%
                          </span>
                          {utilization >= 100 && (
                            <AlertCircle className="w-4 h-4 text-red-400" />
                          )}
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEditModal(budget)}
                            className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-700 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(budget.id)}
                            className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}

      {/* 예산 추가/수정 모달 */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingBudget(null);
        }}
        title={editingBudget ? '예산 수정' : '새 예산 추가'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">카테고리 *</label>
              <select
                name="category"
                defaultValue={editingBudget?.category || ''}
                className="select-field"
                required
              >
                <option value="">선택하세요</option>
                {BUDGET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">항목명 *</label>
              <input
                type="text"
                name="item"
                defaultValue={editingBudget?.item}
                placeholder="예: 현수막 제작"
                className="input-field"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">계획 금액 (원) *</label>
              <input
                type="number"
                name="planned"
                defaultValue={editingBudget?.planned}
                placeholder="예: 5000000"
                className="input-field"
                required
                min={1}
              />
            </div>
            <div>
              <label className="input-label">집행 금액 (원)</label>
              <input
                type="number"
                name="spent"
                defaultValue={editingBudget?.spent || 0}
                placeholder="예: 3000000"
                className="input-field"
                min={0}
              />
            </div>
          </div>

          <div>
            <label className="input-label">날짜</label>
            <input
              type="date"
              name="date"
              defaultValue={
                editingBudget?.date ? format(new Date(editingBudget.date), 'yyyy-MM-dd') : ''
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="input-label">설명</label>
            <textarea
              name="description"
              defaultValue={editingBudget?.description || ''}
              placeholder="예산 항목에 대한 설명을 입력하세요"
              className="input-field h-24 resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingBudget(null);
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
                : editingBudget
                ? '수정'
                : '추가'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}




