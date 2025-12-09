import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3,
  Plus,
  Search,
  Edit2,
  Trash2,
  TrendingUp,
  TrendingDown,
  Minus,
  Calendar,
  Building,
  Users,
  AlertCircle,
  Target,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
  AreaChart,
  Area,
} from 'recharts';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import ExportDropdown from '../components/ExportDropdown';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { PollResult } from '../types';

export default function Polls() {
  const { currentCampaign } = useCampaign();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPoll, setEditingPoll] = useState<PollResult | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const { data: polls = [], isLoading } = useQuery({
    queryKey: ['polls', currentCampaign?.id],
    queryFn: () => (currentCampaign ? api.getPolls(currentCampaign.id) : []),
    enabled: !!currentCampaign,
  });

  const createMutation = useMutation({
    mutationFn: api.createPoll,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['polls'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('여론조사가 등록되었습니다.');
      setIsModalOpen(false);
    },
    onError: () => toast.error('등록에 실패했습니다.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<PollResult> }) =>
      api.updatePoll(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['polls'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('여론조사가 수정되었습니다.');
      setIsModalOpen(false);
      setEditingPoll(null);
    },
    onError: () => toast.error('수정에 실패했습니다.'),
  });

  const deleteMutation = useMutation({
    mutationFn: api.deletePoll,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['polls'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('여론조사가 삭제되었습니다.');
    },
    onError: () => toast.error('삭제에 실패했습니다.'),
  });

  // 내보내기용 데이터 (Hooks 규칙 준수를 위해 조건부 return 전에 선언)
  const exportData = useMemo(() => polls.map(p => ({
    조사일: p.pollDate ? format(new Date(p.pollDate), 'yyyy-MM-dd') : '',
    조사기관: p.source,
    지지율: p.supportRate,
    경쟁후보1: p.competitor1Name || '',
    경쟁후보1지지율: p.competitor1Rate || '',
    경쟁후보2: p.competitor2Name || '',
    경쟁후보2지지율: p.competitor2Rate || '',
    부동층: p.undecided || '',
    표본크기: p.sampleSize || '',
    오차범위: p.marginError || '',
    비고: p.notes || '',
  })), [polls]);

  if (!currentCampaign) {
    return (
      <Empty
        title="캠페인을 선택해주세요"
        description="여론조사 관리를 위해 먼저 캠페인을 선택해주세요."
      />
    );
  }

  if (isLoading) {
    return <PageLoading />;
  }

  const sortedPolls = [...polls].sort(
    (a, b) => new Date(b.pollDate).getTime() - new Date(a.pollDate).getTime()
  );

  const filteredPolls = sortedPolls.filter(
    (poll) =>
      poll.source.toLowerCase().includes(searchTerm.toLowerCase()) ||
      poll.notes?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // 추이 데이터 (날짜순 정렬)
  const trendData = [...polls]
    .sort((a, b) => new Date(a.pollDate).getTime() - new Date(b.pollDate).getTime())
    .map((poll) => ({
      date: poll.pollDate ? format(new Date(poll.pollDate), 'M/d') : '',
      fullDate: poll.pollDate ? format(new Date(poll.pollDate), 'yyyy년 M월 d일') : '',
      후보: poll.supportRate,
      경쟁1: poll.competitor1Rate || null,
      경쟁2: poll.competitor2Rate || null,
      부동층: poll.undecided || null,
      경쟁1Name: poll.competitor1Name,
      경쟁2Name: poll.competitor2Name,
    }));

  // 통계 계산
  const latestPoll = sortedPolls[0];
  const previousPoll = sortedPolls[1];
  const change = latestPoll && previousPoll
    ? latestPoll.supportRate - previousPoll.supportRate
    : 0;

  const avgSupport = polls.length > 0
    ? polls.reduce((sum, p) => sum + p.supportRate, 0) / polls.length
    : 0;

  const maxSupport = polls.length > 0
    ? Math.max(...polls.map((p) => p.supportRate))
    : 0;

  const minSupport = polls.length > 0
    ? Math.min(...polls.map((p) => p.supportRate))
    : 0;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      campaignId: currentCampaign.id,
      pollDate: formData.get('pollDate') as string,
      source: formData.get('source') as string,
      supportRate: parseFloat(formData.get('supportRate') as string),
      competitor1Name: (formData.get('competitor1Name') as string) || null,
      competitor1Rate: formData.get('competitor1Rate')
        ? parseFloat(formData.get('competitor1Rate') as string)
        : null,
      competitor2Name: (formData.get('competitor2Name') as string) || null,
      competitor2Rate: formData.get('competitor2Rate')
        ? parseFloat(formData.get('competitor2Rate') as string)
        : null,
      undecided: formData.get('undecided')
        ? parseFloat(formData.get('undecided') as string)
        : null,
      sampleSize: formData.get('sampleSize')
        ? parseInt(formData.get('sampleSize') as string)
        : null,
      marginError: formData.get('marginError')
        ? parseFloat(formData.get('marginError') as string)
        : null,
      notes: (formData.get('notes') as string) || null,
    };

    if (editingPoll) {
      updateMutation.mutate({ id: editingPoll.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const openEditModal = (poll: PollResult) => {
    setEditingPoll(poll);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('이 여론조사를 삭제하시겠습니까?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-8" id="polls-content">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-cyan-400" />
            여론조사 분석
          </h1>
          <p className="text-slate-400 mt-1">여론조사 결과를 기록하고 추이를 분석하세요 · 총 {polls.length}건</p>
        </div>
        <div className="flex items-center gap-3">
          <ExportDropdown
            data={exportData}
            filename={`여론조사_${format(new Date(), 'yyyyMMdd')}`}
            printId="polls-content"
            printTitle="여론조사 분석 보고서"
          />
          <button
            onClick={() => {
              setEditingPoll(null);
              setIsModalOpen(true);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            조사 등록
          </button>
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-cyan-700 flex items-center justify-center">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">최신 지지율</p>
              <p className="text-2xl font-bold text-white">
                {latestPoll ? `${latestPoll.supportRate}%` : '-'}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-xl bg-gradient-to-br ${
                change > 0
                  ? 'from-emerald-500 to-emerald-700'
                  : change < 0
                  ? 'from-red-500 to-red-700'
                  : 'from-slate-500 to-slate-700'
              } flex items-center justify-center`}
            >
              {change > 0 ? (
                <TrendingUp className="w-6 h-6 text-white" />
              ) : change < 0 ? (
                <TrendingDown className="w-6 h-6 text-white" />
              ) : (
                <Minus className="w-6 h-6 text-white" />
              )}
            </div>
            <div>
              <p className="text-sm text-slate-400">변동</p>
              <p
                className={`text-2xl font-bold ${
                  change > 0
                    ? 'text-emerald-400'
                    : change < 0
                    ? 'text-red-400'
                    : 'text-slate-400'
                }`}
              >
                {change > 0 ? '+' : ''}{change.toFixed(1)}%p
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">평균 지지율</p>
              <p className="text-2xl font-bold text-white">{avgSupport.toFixed(1)}%</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">최고 지지율</p>
              <p className="text-2xl font-bold text-emerald-400">{maxSupport}%</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
              <TrendingDown className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">최저 지지율</p>
              <p className="text-2xl font-bold text-amber-400">{minSupport}%</p>
            </div>
          </div>
        </Card>
      </div>

      {/* 차트 섹션 */}
      {trendData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 지지율 추이 */}
          <Card>
            <h2 className="text-lg font-semibold text-white mb-6">지지율 추이</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 60]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                  }}
                  labelFormatter={(_, payload) => payload[0]?.payload.fullDate || ''}
                />
                <Legend />
                <ReferenceLine y={avgSupport} stroke="#3b82f6" strokeDasharray="5 5" />
                <Line
                  type="monotone"
                  dataKey="후보"
                  stroke="#06b6d4"
                  strokeWidth={3}
                  dot={{ fill: '#06b6d4', strokeWidth: 2 }}
                  activeDot={{ r: 8 }}
                  name={currentCampaign.candidate}
                />
                <Line
                  type="monotone"
                  dataKey="경쟁1"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ fill: '#ef4444' }}
                  name="경쟁후보 1"
                />
                <Line
                  type="monotone"
                  dataKey="경쟁2"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ fill: '#f59e0b' }}
                  name="경쟁후보 2"
                />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* 부동층 추이 */}
          <Card>
            <h2 className="text-lg font-semibold text-white mb-6">부동층 추이</h2>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 50]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                  }}
                  labelFormatter={(_, payload) => payload[0]?.payload.fullDate || ''}
                />
                <Area
                  type="monotone"
                  dataKey="부동층"
                  stroke="#8b5cf6"
                  fill="#8b5cf6"
                  fillOpacity={0.3}
                  name="부동층"
                />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}

      {/* 최근 조사 비교 */}
      {latestPoll && (
        <Card>
          <h2 className="text-lg font-semibold text-white mb-6">최근 여론조사 상세</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-cyan-500 to-cyan-700 flex items-center justify-center mb-3">
                <span className="text-2xl font-bold text-white">{latestPoll.supportRate}%</span>
              </div>
              <p className="font-semibold text-white">{currentCampaign.candidate}</p>
              <p className="text-xs text-slate-400">우리 후보</p>
            </div>
            {latestPoll.competitor1Name && (
              <div className="text-center">
                <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center mb-3">
                  <span className="text-2xl font-bold text-white">
                    {latestPoll.competitor1Rate || 0}%
                  </span>
                </div>
                <p className="font-semibold text-white">{latestPoll.competitor1Name}</p>
                <p className="text-xs text-slate-400">경쟁후보 1</p>
              </div>
            )}
            {latestPoll.competitor2Name && (
              <div className="text-center">
                <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center mb-3">
                  <span className="text-2xl font-bold text-white">
                    {latestPoll.competitor2Rate || 0}%
                  </span>
                </div>
                <p className="font-semibold text-white">{latestPoll.competitor2Name}</p>
                <p className="text-xs text-slate-400">경쟁후보 2</p>
              </div>
            )}
            {latestPoll.undecided && (
              <div className="text-center">
                <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-slate-500 to-slate-700 flex items-center justify-center mb-3">
                  <span className="text-2xl font-bold text-white">{latestPoll.undecided}%</span>
                </div>
                <p className="font-semibold text-white">부동층</p>
                <p className="text-xs text-slate-400">미결정</p>
              </div>
            )}
          </div>
          <div className="mt-6 pt-6 border-t border-slate-700 flex items-center justify-between text-sm text-slate-400">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {latestPoll.pollDate ? format(new Date(latestPoll.pollDate), 'yyyy년 M월 d일', { locale: ko }) : ''}
              </span>
              <span className="flex items-center gap-2">
                <Building className="w-4 h-4" />
                {latestPoll.source}
              </span>
            </div>
            <div className="flex items-center gap-4">
              {latestPoll.sampleSize && (
                <span className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  표본 {latestPoll.sampleSize.toLocaleString()}명
                </span>
              )}
              {latestPoll.marginError && (
                <span className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  오차범위 ±{latestPoll.marginError}%p
                </span>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* 검색 */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="조사기관 검색..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-field pl-12"
        />
      </div>

      {/* 여론조사 목록 */}
      {filteredPolls.length === 0 ? (
        <Empty
          title="등록된 여론조사가 없습니다"
          description="여론조사 결과를 등록하여 추이를 분석하세요."
        />
      ) : (
        <div className="table-container">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left">조사일</th>
                <th className="table-cell text-left">조사기관</th>
                <th className="table-cell text-right">우리 후보</th>
                <th className="table-cell text-right">경쟁후보 1</th>
                <th className="table-cell text-right">경쟁후보 2</th>
                <th className="table-cell text-right">부동층</th>
                <th className="table-cell text-center">표본/오차</th>
                <th className="table-cell text-center">관리</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {filteredPolls.map((poll, index) => (
                  <motion.tr
                    key={poll.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="table-row"
                  >
                    <td className="table-cell">
                      <span className="font-medium text-white">
                        {poll.pollDate ? format(new Date(poll.pollDate), 'yyyy.MM.dd') : ''}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className="text-slate-300">{poll.source}</span>
                    </td>
                    <td className="table-cell text-right">
                      <span className="text-lg font-bold text-cyan-400">{poll.supportRate}%</span>
                    </td>
                    <td className="table-cell text-right">
                      {poll.competitor1Name ? (
                        <div>
                          <span className="font-semibold text-red-400">
                            {poll.competitor1Rate}%
                          </span>
                          <p className="text-xs text-slate-500">{poll.competitor1Name}</p>
                        </div>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </td>
                    <td className="table-cell text-right">
                      {poll.competitor2Name ? (
                        <div>
                          <span className="font-semibold text-amber-400">
                            {poll.competitor2Rate}%
                          </span>
                          <p className="text-xs text-slate-500">{poll.competitor2Name}</p>
                        </div>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </td>
                    <td className="table-cell text-right">
                      <span className="text-slate-400">
                        {poll.undecided ? `${poll.undecided}%` : '-'}
                      </span>
                    </td>
                    <td className="table-cell text-center text-sm text-slate-400">
                      {poll.sampleSize && <span>{poll.sampleSize.toLocaleString()}명</span>}
                      {poll.marginError && <span className="block">±{poll.marginError}%p</span>}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openEditModal(poll)}
                          className="p-2 text-slate-400 hover:text-cyan-400 hover:bg-slate-700 rounded-lg"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(poll.id)}
                          className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}

      {/* 여론조사 등록/수정 모달 */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPoll(null);
        }}
        title={editingPoll ? '여론조사 수정' : '새 여론조사 등록'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">조사일 *</label>
              <input
                type="date"
                name="pollDate"
                defaultValue={
                  editingPoll?.pollDate
                    ? format(new Date(editingPoll.pollDate), 'yyyy-MM-dd')
                    : ''
                }
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="input-label">조사기관 *</label>
              <input
                type="text"
                name="source"
                defaultValue={editingPoll?.source}
                placeholder="예: 리얼미터"
                className="input-field"
                required
              />
            </div>
          </div>

          <div>
            <label className="input-label">우리 후보 지지율 (%) *</label>
            <input
              type="number"
              name="supportRate"
              defaultValue={editingPoll?.supportRate}
              placeholder="예: 35.5"
              className="input-field"
              step="0.1"
              min={0}
              max={100}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">경쟁후보 1 이름</label>
              <input
                type="text"
                name="competitor1Name"
                defaultValue={editingPoll?.competitor1Name || ''}
                placeholder="예: 홍길동"
                className="input-field"
              />
            </div>
            <div>
              <label className="input-label">경쟁후보 1 지지율 (%)</label>
              <input
                type="number"
                name="competitor1Rate"
                defaultValue={editingPoll?.competitor1Rate || ''}
                placeholder="예: 28.5"
                className="input-field"
                step="0.1"
                min={0}
                max={100}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">경쟁후보 2 이름</label>
              <input
                type="text"
                name="competitor2Name"
                defaultValue={editingPoll?.competitor2Name || ''}
                placeholder="예: 김철수"
                className="input-field"
              />
            </div>
            <div>
              <label className="input-label">경쟁후보 2 지지율 (%)</label>
              <input
                type="number"
                name="competitor2Rate"
                defaultValue={editingPoll?.competitor2Rate || ''}
                placeholder="예: 20.0"
                className="input-field"
                step="0.1"
                min={0}
                max={100}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="input-label">부동층 (%)</label>
              <input
                type="number"
                name="undecided"
                defaultValue={editingPoll?.undecided || ''}
                placeholder="예: 15.5"
                className="input-field"
                step="0.1"
                min={0}
                max={100}
              />
            </div>
            <div>
              <label className="input-label">표본 수</label>
              <input
                type="number"
                name="sampleSize"
                defaultValue={editingPoll?.sampleSize || ''}
                placeholder="예: 1000"
                className="input-field"
                min={1}
              />
            </div>
            <div>
              <label className="input-label">오차범위 (%p)</label>
              <input
                type="number"
                name="marginError"
                defaultValue={editingPoll?.marginError || ''}
                placeholder="예: 3.1"
                className="input-field"
                step="0.1"
                min={0}
              />
            </div>
          </div>

          <div>
            <label className="input-label">메모</label>
            <textarea
              name="notes"
              defaultValue={editingPoll?.notes || ''}
              placeholder="조사 관련 특이사항이나 메모"
              className="input-field h-24 resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingPoll(null);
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
                : editingPoll
                ? '수정'
                : '등록'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}




