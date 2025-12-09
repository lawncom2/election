import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UserCheck,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  Edit2,
  Trash2,
  Filter,
  Clock,
  Award,
  Users,
  Activity,
  Calendar,
} from 'lucide-react';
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
import { Volunteer } from '../types';

const SKILLS = [
  '유세 지원',
  '전화 홍보',
  '온라인 홍보',
  '차량 지원',
  '행사 진행',
  '자료 배포',
  '사무 보조',
  '영상 제작',
  '디자인',
  '기타',
];

// 안전한 JSON 파싱 (컴포넌트 외부)
const safeJsonParse = (str: string | null | undefined): string[] => {
  if (!str) return [];
  try {
    return JSON.parse(str);
  } catch {
    return [];
  }
};

export default function Volunteers() {
  const { currentCampaign } = useCampaign();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVolunteer, setEditingVolunteer] = useState<Volunteer | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const { data: volunteers = [], isLoading } = useQuery({
    queryKey: ['volunteers', currentCampaign?.id],
    queryFn: () => (currentCampaign ? api.getVolunteers(currentCampaign.id) : []),
    enabled: !!currentCampaign,
  });

  const createMutation = useMutation({
    mutationFn: api.createVolunteer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('자원봉사자가 등록되었습니다.');
      setIsModalOpen(false);
    },
    onError: () => toast.error('등록에 실패했습니다.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Volunteer> }) =>
      api.updateVolunteer(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('정보가 수정되었습니다.');
      setIsModalOpen(false);
      setEditingVolunteer(null);
    },
    onError: () => toast.error('수정에 실패했습니다.'),
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteVolunteer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('봉사자가 삭제되었습니다.');
    },
    onError: () => toast.error('삭제에 실패했습니다.'),
  });

  // 내보내기용 데이터 (Hooks 규칙 준수를 위해 조건부 return 전에 선언)
  const exportData = useMemo(() => volunteers.map(v => ({
    이름: v.name,
    연락처: v.phone || '',
    이메일: v.email || '',
    지역: v.region || '',
    상태: v.status === 'active' ? '활동' : '비활동',
    가능스킬: safeJsonParse(v.skills).join(', '),
    가용시간: safeJsonParse(v.availability).join(', '),
    등록일: v.joinedAt ? format(new Date(v.joinedAt), 'yyyy-MM-dd') : '',
    메모: v.notes || '',
  })), [volunteers]);

  if (!currentCampaign) {
    return (
      <Empty
        title="캠페인을 선택해주세요"
        description="자원봉사자 관리를 위해 먼저 캠페인을 선택해주세요."
      />
    );
  }

  if (isLoading) {
    return <PageLoading />;
  }

  const filteredVolunteers = volunteers.filter((volunteer) => {
    const matchesSearch =
      volunteer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      volunteer.phone?.includes(searchTerm) ||
      volunteer.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || volunteer.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const activeCount = volunteers.filter((v) => v.status === 'active').length;
  const totalHours = volunteers.reduce((sum, v) => {
    if (v.activities) {
      return sum + v.activities.reduce((h, a) => h + a.hours, 0);
    }
    return sum;
  }, 0);

  // 지역별 통계
  const regionStats = volunteers.reduce((acc, v) => {
    const region = v.region || '미지정';
    acc[region] = (acc[region] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const selectedSkills = SKILLS.filter((skill) => formData.get(`skill_${skill}`));
    
    const data = {
      campaignId: currentCampaign.id,
      name: formData.get('name') as string,
      phone: (formData.get('phone') as string) || null,
      email: (formData.get('email') as string) || null,
      region: (formData.get('region') as string) || null,
      skills: selectedSkills.length > 0 ? JSON.stringify(selectedSkills) : null,
      availability: (formData.get('availability') as string) || null,
      status: (formData.get('status') as string) || 'active',
      notes: (formData.get('notes') as string) || null,
    };

    if (editingVolunteer) {
      updateMutation.mutate({ id: editingVolunteer.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const openEditModal = (volunteer: Volunteer) => {
    setEditingVolunteer(volunteer);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('이 봉사자를 삭제하시겠습니까?')) {
      deleteMutation.mutate(id);
    }
  };

  const toggleStatus = (volunteer: Volunteer) => {
    const newStatus = volunteer.status === 'active' ? 'inactive' : 'active';
    updateMutation.mutate({
      id: volunteer.id,
      data: { status: newStatus },
    });
  };

  return (
    <div className="space-y-8" id="volunteers-content">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <UserCheck className="w-8 h-8 text-purple-400" />
            자원봉사자 관리
          </h1>
          <p className="text-slate-400 mt-1">캠페인을 함께 할 자원봉사자를 관리하세요 · 총 {volunteers.length}명</p>
        </div>
        <div className="flex items-center gap-3">
          <ExportDropdown
            data={exportData}
            filename={`자원봉사자_${format(new Date(), 'yyyyMMdd')}`}
            printId="volunteers-content"
            printTitle="자원봉사자 명단"
          />
          <button
            onClick={() => {
              setEditingVolunteer(null);
              setIsModalOpen(true);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            봉사자 등록
          </button>
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">전체 봉사자</p>
              <p className="text-2xl font-bold text-white">{volunteers.length}명</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">활동 중</p>
              <p className="text-2xl font-bold text-emerald-400">{activeCount}명</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">총 봉사 시간</p>
              <p className="text-2xl font-bold text-white">{totalHours}시간</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400">활동 지역</p>
              <p className="text-2xl font-bold text-white">{Object.keys(regionStats).length}곳</p>
            </div>
          </div>
        </Card>
      </div>

      {/* 지역별 분포 */}
      {Object.keys(regionStats).length > 0 && (
        <Card>
          <h2 className="text-lg font-semibold text-white mb-4">지역별 봉사자 분포</h2>
          <div className="flex flex-wrap gap-3">
            {Object.entries(regionStats)
              .sort((a, b) => b[1] - a[1])
              .map(([region, count]) => (
                <div
                  key={region}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-800/50 rounded-xl border border-slate-700"
                >
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <span className="text-white">{region}</span>
                  <span className="text-purple-400 font-semibold">{count}명</span>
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
            placeholder="이름, 연락처 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-12"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-slate-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'inactive')}
            className="select-field w-36"
          >
            <option value="all">전체</option>
            <option value="active">활동 중</option>
            <option value="inactive">비활동</option>
          </select>
        </div>
        <div className="flex items-center border border-slate-700 rounded-xl overflow-hidden">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-4 py-2 text-sm ${
              viewMode === 'grid'
                ? 'bg-purple-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            카드
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 text-sm ${
              viewMode === 'list'
                ? 'bg-purple-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            목록
          </button>
        </div>
      </div>

      {/* 봉사자 목록 */}
      {filteredVolunteers.length === 0 ? (
        <Empty
          title="등록된 봉사자가 없습니다"
          description="새 자원봉사자를 등록하여 캠페인에 함께 하세요."
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredVolunteers.map((volunteer, index) => {
              const skills = safeJsonParse(volunteer.skills);
              return (
                <motion.div
                  key={volunteer.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card hover className="h-full">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${
                            volunteer.status === 'active'
                              ? 'bg-gradient-to-br from-purple-500 to-purple-700 text-white'
                              : 'bg-slate-700 text-slate-400'
                          }`}
                        >
                          {volunteer.name.charAt(0)}
                        </div>
                        <div>
                          <h3 className="font-semibold text-white">{volunteer.name}</h3>
                          <span
                            className={`text-xs ${
                              volunteer.status === 'active'
                                ? 'text-emerald-400'
                                : 'text-slate-500'
                            }`}
                          >
                            {volunteer.status === 'active' ? '● 활동 중' : '○ 비활동'}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => openEditModal(volunteer)}
                          className="p-2 text-slate-400 hover:text-purple-400 hover:bg-slate-700 rounded-lg"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(volunteer.id)}
                          className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      {volunteer.phone && (
                        <div className="flex items-center gap-2 text-slate-400">
                          <Phone className="w-4 h-4" />
                          <span>{volunteer.phone}</span>
                        </div>
                      )}
                      {volunteer.email && (
                        <div className="flex items-center gap-2 text-slate-400">
                          <Mail className="w-4 h-4" />
                          <span className="truncate">{volunteer.email}</span>
                        </div>
                      )}
                      {volunteer.region && (
                        <div className="flex items-center gap-2 text-slate-400">
                          <MapPin className="w-4 h-4" />
                          <span>{volunteer.region}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-slate-400">
                        <Calendar className="w-4 h-4" />
                        <span>
                          {volunteer.joinedAt ? format(new Date(volunteer.joinedAt), 'yyyy년 M월 d일', { locale: ko }) : ''} 등록
                        </span>
                      </div>
                    </div>

                    {skills.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-slate-700">
                        <p className="text-xs text-slate-400 mb-2">보유 역량</p>
                        <div className="flex flex-wrap gap-1">
                          {skills.slice(0, 4).map((skill: string) => (
                            <span
                              key={skill}
                              className="px-2 py-1 bg-purple-500/20 text-purple-400 text-xs rounded-full"
                            >
                              {skill}
                            </span>
                          ))}
                          {skills.length > 4 && (
                            <span className="px-2 py-1 text-slate-500 text-xs">
                              +{skills.length - 4}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="mt-4 pt-4 border-t border-slate-700">
                      <button
                        onClick={() => toggleStatus(volunteer)}
                        className={`w-full py-2 rounded-lg text-sm font-medium transition-colors ${
                          volunteer.status === 'active'
                            ? 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                            : 'bg-purple-600 text-white hover:bg-purple-500'
                        }`}
                      >
                        {volunteer.status === 'active' ? '비활동으로 변경' : '활동으로 변경'}
                      </button>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <div className="table-container">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left">이름</th>
                <th className="table-cell text-left">연락처</th>
                <th className="table-cell text-left">지역</th>
                <th className="table-cell text-left">역량</th>
                <th className="table-cell text-center">상태</th>
                <th className="table-cell text-left">등록일</th>
                <th className="table-cell text-center">관리</th>
              </tr>
            </thead>
            <tbody>
              {filteredVolunteers.map((volunteer, index) => {
                const skills = safeJsonParse(volunteer.skills);
                return (
                  <motion.tr
                    key={volunteer.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="table-row"
                  >
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                            volunteer.status === 'active'
                              ? 'bg-purple-600 text-white'
                              : 'bg-slate-700 text-slate-400'
                          }`}
                        >
                          {volunteer.name.charAt(0)}
                        </div>
                        <span className="font-medium text-white">{volunteer.name}</span>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="space-y-1">
                        {volunteer.phone && (
                          <p className="text-slate-300">{volunteer.phone}</p>
                        )}
                        {volunteer.email && (
                          <p className="text-slate-400 text-xs">{volunteer.email}</p>
                        )}
                      </div>
                    </td>
                    <td className="table-cell text-slate-300">{volunteer.region || '-'}</td>
                    <td className="table-cell">
                      <div className="flex flex-wrap gap-1">
                        {skills.slice(0, 2).map((skill: string) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 bg-purple-500/20 text-purple-400 text-xs rounded"
                          >
                            {skill}
                          </span>
                        ))}
                        {skills.length > 2 && (
                          <span className="text-slate-500 text-xs">+{skills.length - 2}</span>
                        )}
                      </div>
                    </td>
                    <td className="table-cell text-center">
                      <button
                        onClick={() => toggleStatus(volunteer)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          volunteer.status === 'active'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-slate-500/20 text-slate-400'
                        }`}
                      >
                        {volunteer.status === 'active' ? '활동 중' : '비활동'}
                      </button>
                    </td>
                    <td className="table-cell text-slate-400 text-sm">
                      {volunteer.joinedAt ? format(new Date(volunteer.joinedAt), 'yyyy.MM.dd') : ''}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openEditModal(volunteer)}
                          className="p-2 text-slate-400 hover:text-purple-400 hover:bg-slate-700 rounded-lg"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(volunteer.id)}
                          className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 봉사자 등록/수정 모달 */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingVolunteer(null);
        }}
        title={editingVolunteer ? '봉사자 정보 수정' : '새 봉사자 등록'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">이름 *</label>
              <input
                type="text"
                name="name"
                defaultValue={editingVolunteer?.name}
                placeholder="홍길동"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="input-label">상태</label>
              <select
                name="status"
                defaultValue={editingVolunteer?.status || 'active'}
                className="select-field"
              >
                <option value="active">활동 중</option>
                <option value="inactive">비활동</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">연락처</label>
              <input
                type="tel"
                name="phone"
                defaultValue={editingVolunteer?.phone || ''}
                placeholder="010-1234-5678"
                className="input-field"
              />
            </div>
            <div>
              <label className="input-label">이메일</label>
              <input
                type="email"
                name="email"
                defaultValue={editingVolunteer?.email || ''}
                placeholder="example@email.com"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="input-label">활동 지역</label>
            <input
              type="text"
              name="region"
              defaultValue={editingVolunteer?.region || ''}
              placeholder="예: 강남구"
              className="input-field"
            />
          </div>

          <div>
            <label className="input-label">보유 역량</label>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {SKILLS.map((skill) => {
                const existingSkills = safeJsonParse(editingVolunteer?.skills);
                return (
                  <label
                    key={skill}
                    className="flex items-center gap-2 px-3 py-2 bg-slate-800/50 rounded-lg cursor-pointer hover:bg-slate-700/50"
                  >
                    <input
                      type="checkbox"
                      name={`skill_${skill}`}
                      defaultChecked={existingSkills.includes(skill)}
                      className="rounded border-slate-600 bg-slate-800 text-purple-500 focus:ring-purple-500"
                    />
                    <span className="text-sm text-slate-300">{skill}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="input-label">가용 시간</label>
            <input
              type="text"
              name="availability"
              defaultValue={editingVolunteer?.availability || ''}
              placeholder="예: 주말 오전, 평일 저녁"
              className="input-field"
            />
          </div>

          <div>
            <label className="input-label">메모</label>
            <textarea
              name="notes"
              defaultValue={editingVolunteer?.notes || ''}
              placeholder="특이사항이나 추가 정보를 입력하세요"
              className="input-field h-24 resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingVolunteer(null);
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
                : editingVolunteer
                ? '수정'
                : '등록'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}




