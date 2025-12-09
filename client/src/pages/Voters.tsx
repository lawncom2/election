import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Plus,
  Search,
  MapPin,
  UserCircle,
  TrendingUp,
  Edit2,
  Trash2,
  Filter,
  BarChart3,
  PieChart,
  Sparkles,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartPie,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import ExportDropdown from '../components/ExportDropdown';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { VoterSegment } from '../types';

const AGE_GROUPS = ['20대', '30대', '40대', '50대', '60대 이상'];
const GENDERS = [
  { value: 'all', label: '전체' },
  { value: 'male', label: '남성' },
  { value: 'female', label: '여성' },
];
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

// 안전한 JSON 파싱 (컴포넌트 외부)
const safeJsonParse = (str: string | null | undefined): string[] => {
  if (!str) return [];
  try {
    return JSON.parse(str);
  } catch {
    return [];
  }
};

export default function Voters() {
  const { currentCampaign } = useCampaign();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<VoterSegment | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRegion, setFilterRegion] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'chart'>('list');

  const { data: segments = [], isLoading } = useQuery({
    queryKey: ['voters', currentCampaign?.id],
    queryFn: () => currentCampaign ? api.getVoterSegments(currentCampaign.id) : [],
    enabled: !!currentCampaign,
  });

  const createMutation = useMutation({
    mutationFn: api.createVoterSegment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voters'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('유권자 세그먼트가 추가되었습니다.');
      setIsModalOpen(false);
    },
    onError: () => toast.error('세그먼트 추가에 실패했습니다.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<VoterSegment> }) =>
      api.updateVoterSegment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voters'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('세그먼트가 수정되었습니다.');
      setIsModalOpen(false);
      setEditingSegment(null);
    },
    onError: () => toast.error('세그먼트 수정에 실패했습니다.'),
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteVoterSegment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voters'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('세그먼트가 삭제되었습니다.');
    },
    onError: () => toast.error('세그먼트 삭제에 실패했습니다.'),
  });

  // 내보내기용 데이터 (Hooks 규칙 준수를 위해 조건부 return 전에 선언)
  const exportData = useMemo(() => segments.map(s => ({
    세그먼트명: s.name,
    지역: s.region,
    연령대: s.ageGroup || '',
    성별: s.gender === 'male' ? '남성' : s.gender === 'female' ? '여성' : '전체',
    유권자수: s.population,
    지지율: s.supportRate || '',
    주요관심사: safeJsonParse(s.keyIssues).join(', '),
    메모: s.notes || '',
  })), [segments]);

  if (!currentCampaign) {
    return (
      <Empty
        title="캠페인을 선택해주세요"
        description="유권자 분석을 위해 먼저 캠페인을 선택해주세요."
      />
    );
  }

  if (isLoading) {
    return <PageLoading />;
  }

  const regions = Array.from(new Set(segments.map((s) => s.region)));
  const filteredSegments = segments.filter((segment) => {
    const matchesSearch =
      segment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      segment.region.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRegion = !filterRegion || segment.region === filterRegion;
    return matchesSearch && matchesRegion;
  });

  // 통계 계산
  const totalPopulation = segments.reduce((sum, s) => sum + s.population, 0);
  const avgSupportRate =
    segments.length > 0 && totalPopulation > 0
      ? segments.reduce((sum, s) => sum + (s.supportRate || 0) * s.population, 0) / totalPopulation
      : 0;

  // 지역별 데이터
  const regionData = regions.map((region) => {
    const regionSegments = segments.filter((s) => s.region === region);
    const population = regionSegments.reduce((sum, s) => sum + s.population, 0);
    const weightedSupport = regionSegments.reduce(
      (sum, s) => sum + (s.supportRate || 0) * s.population,
      0
    );
    return {
      region,
      population,
      supportRate: population > 0 ? Math.round((weightedSupport / population) * 10) / 10 : 0,
    };
  });

  // 연령별 데이터
  const ageData = AGE_GROUPS.map((ageGroup) => {
    const ageSegments = segments.filter((s) => s.ageGroup === ageGroup);
    const population = ageSegments.reduce((sum, s) => sum + s.population, 0);
    const weightedSupport = ageSegments.reduce(
      (sum, s) => sum + (s.supportRate || 0) * s.population,
      0
    );
    return {
      ageGroup,
      population,
      supportRate: population > 0 ? Math.round((weightedSupport / population) * 10) / 10 : 0,
    };
  }).filter((d) => d.population > 0);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      campaignId: currentCampaign.id,
      name: formData.get('name') as string,
      region: formData.get('region') as string,
      ageGroup: (formData.get('ageGroup') as string) || null,
      gender: (formData.get('gender') as string) || null,
      population: parseInt(formData.get('population') as string),
      supportRate: formData.get('supportRate')
        ? parseFloat(formData.get('supportRate') as string)
        : null,
      keyIssues: (formData.get('keyIssues') as string) || null,
      notes: (formData.get('notes') as string) || null,
    };

    if (editingSegment) {
      updateMutation.mutate({ id: editingSegment.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const openEditModal = (segment: VoterSegment) => {
    setEditingSegment(segment);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('이 세그먼트를 삭제하시겠습니까?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-8" id="voters-content">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Users className="w-8 h-8 text-blue-400" />
            유권자 분석
          </h1>
          <p className="text-slate-400 mt-1">지역별, 연령별 유권자 세그먼트를 분석하세요 · 총 {segments.length}개 세그먼트</p>
        </div>
        <div className="flex items-center gap-3">
          <ExportDropdown
            data={exportData}
            filename={`유권자분석_${format(new Date(), 'yyyyMMdd')}`}
            printId="voters-content"
            printTitle="유권자 분석 보고서"
          />
          <button
            onClick={() => {
              setEditingSegment(null);
              setIsModalOpen(true);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            세그먼트 추가
          </button>
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">총 유권자</p>
              <p className="text-2xl font-bold text-white">{totalPopulation.toLocaleString()}명</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">평균 지지율</p>
              <p className="text-2xl font-bold text-white">
                {avgSupportRate > 0 ? `${avgSupportRate.toFixed(1)}%` : '-'}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">분석 지역</p>
              <p className="text-2xl font-bold text-white">{regions.length}개</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">세그먼트 수</p>
              <p className="text-2xl font-bold text-white">{segments.length}개</p>
            </div>
          </div>
        </Card>
      </div>

      {/* 차트 섹션 */}
      {segments.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 지역별 분포 */}
          <Card>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-400" />
                지역별 유권자 현황
              </h2>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={regionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="region" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number, name: string) =>
                    name === 'population' ? `${value.toLocaleString()}명` : `${value}%`
                  }
                />
                <Bar dataKey="population" fill="#3b82f6" name="유권자 수" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* 연령별 분포 */}
          <Card>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <PieChart className="w-5 h-5 text-blue-400" />
                연령별 분포
              </h2>
            </div>
            {ageData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <RechartPie>
                  <Pie
                    data={ageData}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="population"
                    nameKey="ageGroup"
                    label={({ ageGroup, percent }) =>
                      `${ageGroup} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {ageData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number) => `${value.toLocaleString()}명`}
                  />
                </RechartPie>
              </ResponsiveContainer>
            ) : (
              <Empty title="연령 데이터 없음" />
            )}
          </Card>
        </div>
      )}

      {/* 필터 및 검색 */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="세그먼트 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-12"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-slate-400" />
          <select
            value={filterRegion}
            onChange={(e) => setFilterRegion(e.target.value)}
            className="select-field w-40"
          >
            <option value="">전체 지역</option>
            {regions.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center border border-slate-700 rounded-xl overflow-hidden">
          <button
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 text-sm ${
              viewMode === 'list'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            목록
          </button>
          <button
            onClick={() => setViewMode('chart')}
            className={`px-4 py-2 text-sm ${
              viewMode === 'chart'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            차트
          </button>
        </div>
      </div>

      {/* 세그먼트 목록 */}
      {filteredSegments.length === 0 ? (
        <Empty
          title="세그먼트가 없습니다"
          description="새 유권자 세그먼트를 추가하여 분석을 시작하세요."
        />
      ) : viewMode === 'list' ? (
        <div className="table-container">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left">세그먼트</th>
                <th className="table-cell text-left">지역</th>
                <th className="table-cell text-left">연령대</th>
                <th className="table-cell text-right">유권자 수</th>
                <th className="table-cell text-right">지지율</th>
                <th className="table-cell text-center">관리</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {filteredSegments.map((segment, index) => (
                  <motion.tr
                    key={segment.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="table-row"
                  >
                    <td className="table-cell">
                      <div>
                        <p className="font-medium text-white">{segment.name}</p>
                        {segment.notes && (
                          <p className="text-xs text-slate-500 truncate max-w-[200px]">
                            {segment.notes}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-300">{segment.region}</span>
                      </div>
                    </td>
                    <td className="table-cell text-slate-300">
                      {segment.ageGroup || '-'}
                      {segment.gender && segment.gender !== 'all' && (
                        <span className="text-slate-500 ml-2">
                          ({segment.gender === 'male' ? '남' : '여'})
                        </span>
                      )}
                    </td>
                    <td className="table-cell text-right">
                      <span className="font-semibold text-white">
                        {segment.population.toLocaleString()}명
                      </span>
                    </td>
                    <td className="table-cell text-right">
                      {segment.supportRate !== null ? (
                        <span
                          className={`font-semibold ${
                            segment.supportRate >= 40
                              ? 'text-emerald-400'
                              : segment.supportRate >= 30
                              ? 'text-amber-400'
                              : 'text-slate-300'
                          }`}
                        >
                          {segment.supportRate}%
                        </span>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openEditModal(segment)}
                          className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-700 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(segment.id)}
                          className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-lg transition-colors"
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSegments.map((segment) => (
            <Card key={segment.id} hover className="cursor-default">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-white">{segment.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span className="text-sm text-slate-400">{segment.region}</span>
                    {segment.ageGroup && (
                      <>
                        <UserCircle className="w-4 h-4 text-slate-400 ml-2" />
                        <span className="text-sm text-slate-400">{segment.ageGroup}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEditModal(segment)}
                    className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-700 rounded-lg"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(segment.id)}
                    className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <p className="text-xs text-slate-400 mb-1">유권자 수</p>
                  <p className="text-lg font-bold text-white">
                    {segment.population.toLocaleString()}명
                  </p>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <p className="text-xs text-slate-400 mb-1">지지율</p>
                  <p
                    className={`text-lg font-bold ${
                      segment.supportRate
                        ? segment.supportRate >= 40
                          ? 'text-emerald-400'
                          : segment.supportRate >= 30
                          ? 'text-amber-400'
                          : 'text-white'
                        : 'text-slate-500'
                    }`}
                  >
                    {segment.supportRate !== null ? `${segment.supportRate}%` : '-'}
                  </p>
                </div>
              </div>
              {segment.keyIssues && (
                <div className="mt-4 pt-4 border-t border-slate-700">
                  <p className="text-xs text-slate-400 mb-2">주요 관심사</p>
                  <div className="flex flex-wrap gap-1">
                    {safeJsonParse(segment.keyIssues).slice(0, 3).map((issue: string, i: number) => (
                      <span
                        key={i}
                        className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-full"
                      >
                        {issue}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* 세그먼트 추가/수정 모달 */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingSegment(null);
        }}
        title={editingSegment ? '세그먼트 수정' : '새 세그먼트 추가'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">세그먼트 이름 *</label>
              <input
                type="text"
                name="name"
                defaultValue={editingSegment?.name}
                placeholder="예: 강남구 30대 여성"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="input-label">지역 *</label>
              <input
                type="text"
                name="region"
                defaultValue={editingSegment?.region}
                placeholder="예: 강남구"
                className="input-field"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="input-label">연령대</label>
              <select
                name="ageGroup"
                defaultValue={editingSegment?.ageGroup || ''}
                className="select-field"
              >
                <option value="">선택 안함</option>
                {AGE_GROUPS.map((age) => (
                  <option key={age} value={age}>
                    {age}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">성별</label>
              <select
                name="gender"
                defaultValue={editingSegment?.gender || ''}
                className="select-field"
              >
                <option value="">선택 안함</option>
                {GENDERS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">유권자 수 *</label>
              <input
                type="number"
                name="population"
                defaultValue={editingSegment?.population}
                placeholder="예: 50000"
                className="input-field"
                required
                min={1}
              />
            </div>
          </div>

          <div>
            <label className="input-label">예상 지지율 (%)</label>
            <input
              type="number"
              name="supportRate"
              defaultValue={editingSegment?.supportRate || ''}
              placeholder="예: 35.5"
              className="input-field"
              step="0.1"
              min={0}
              max={100}
            />
          </div>

          <div>
            <label className="input-label">주요 관심 이슈 (쉼표로 구분)</label>
            <input
              type="text"
              name="keyIssues"
              defaultValue={safeJsonParse(editingSegment?.keyIssues).join(', ')}
              placeholder="예: 교육, 부동산, 일자리"
              className="input-field"
            />
            <p className="text-xs text-slate-500 mt-1">
              이슈들을 쉼표로 구분해서 입력하세요. 저장시 배열로 변환됩니다.
            </p>
          </div>

          <div>
            <label className="input-label">메모</label>
            <textarea
              name="notes"
              defaultValue={editingSegment?.notes || ''}
              placeholder="추가 정보나 특이사항을 입력하세요"
              className="input-field h-24 resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingSegment(null);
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
                : editingSegment
                ? '수정'
                : '추가'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}




