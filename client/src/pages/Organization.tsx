import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  UserCircle,
  Building,
  Star,
  Filter,
  Grid,
  List,
  Search,
} from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import ExportDropdown from '../components/ExportDropdown';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { Team, OrganizationMember } from '../types';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';

const ROLES = [
  '선거대책본부장',
  '총괄본부장',
  '정책본부장',
  '홍보본부장',
  '조직본부장',
  '전략실장',
  '홍보실장',
  '조직실장',
  '기획팀장',
  '홍보팀장',
  '현장팀장',
  '팀원',
  '자문위원',
];

const DEPARTMENTS = [
  '선거대책본부',
  '정책본부',
  '홍보본부',
  '조직본부',
  '전략실',
  '기획팀',
  '홍보팀',
  '현장팀',
  '자문단',
];

const TEAM_COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16',
];

export default function Organization() {
  const { currentCampaign } = useCampaign();
  const queryClient = useQueryClient();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTeam, setFilterTeam] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [editingMember, setEditingMember] = useState<OrganizationMember | null>(null);

  // Queries
  const { data: teams = [], isLoading: teamsLoading } = useQuery({
    queryKey: ['teams', currentCampaign?.id],
    queryFn: () => currentCampaign ? api.getTeams(currentCampaign.id) : [],
    enabled: !!currentCampaign,
  });

  const { data: members = [], isLoading: membersLoading } = useQuery({
    queryKey: ['members', currentCampaign?.id],
    queryFn: () => currentCampaign ? api.getMembers(currentCampaign.id) : [],
    enabled: !!currentCampaign,
  });

  const { data: stats } = useQuery({
    queryKey: ['organization-stats', currentCampaign?.id],
    queryFn: () => currentCampaign ? api.getOrganizationStats(currentCampaign.id) : null,
    enabled: !!currentCampaign,
  });

  // Export data
  const exportData = useMemo(() => members.map(m => ({
    이름: m.name,
    역할: m.role,
    직책: m.title || '',
    부서: m.department || '',
    팀: teams.find(t => t.id === m.teamId)?.name || '',
    연락처: m.phone || '',
    이메일: m.email || '',
    리더여부: m.isLeader ? '예' : '아니오',
    상태: m.status === 'active' ? '활동' : '비활동',
  })), [members, teams]);

  // Mutations
  const createTeamMutation = useMutation({
    mutationFn: api.createTeam,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      toast.success('팀이 생성되었습니다.');
      setIsTeamModalOpen(false);
    },
    onError: () => toast.error('팀 생성에 실패했습니다.'),
  });

  const updateTeamMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Team> }) =>
      api.updateTeam(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      toast.success('팀 정보가 수정되었습니다.');
      setIsTeamModalOpen(false);
      setEditingTeam(null);
    },
    onError: () => toast.error('팀 수정에 실패했습니다.'),
  });

  const deleteTeamMutation = useMutation({
    mutationFn: api.deleteTeam,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      queryClient.invalidateQueries({ queryKey: ['members'] });
      toast.success('팀이 삭제되었습니다.');
    },
    onError: () => toast.error('팀 삭제에 실패했습니다.'),
  });

  const createMemberMutation = useMutation({
    mutationFn: api.createMember,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['organization-stats'] });
      toast.success('조직원이 등록되었습니다.');
      setIsMemberModalOpen(false);
    },
    onError: () => toast.error('조직원 등록에 실패했습니다.'),
  });

  const updateMemberMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<OrganizationMember> }) =>
      api.updateMember(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['organization-stats'] });
      toast.success('조직원 정보가 수정되었습니다.');
      setIsMemberModalOpen(false);
      setEditingMember(null);
    },
    onError: () => toast.error('조직원 수정에 실패했습니다.'),
  });

  const deleteMemberMutation = useMutation({
    mutationFn: api.deleteMember,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['organization-stats'] });
      toast.success('조직원이 삭제되었습니다.');
    },
    onError: () => toast.error('조직원 삭제에 실패했습니다.'),
  });

  if (!currentCampaign) {
    return <Empty title="캠페인을 선택해주세요" description="조직 관리를 위해 먼저 캠페인을 선택해주세요." />;
  }

  if (teamsLoading || membersLoading) {
    return <PageLoading />;
  }

  const filteredMembers = members.filter(member => {
    const matchesSearch = 
      member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.phone?.includes(searchTerm) ||
      member.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTeam = !filterTeam || member.teamId === filterTeam;
    const matchesDepartment = !filterDepartment || member.department === filterDepartment;
    return matchesSearch && matchesTeam && matchesDepartment;
  });

  const handleTeamSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      campaignId: currentCampaign.id,
      name: formData.get('name') as string,
      description: formData.get('description') as string || null,
      color: formData.get('color') as string || null,
    };

    if (editingTeam) {
      updateTeamMutation.mutate({ id: editingTeam.id, data });
    } else {
      createTeamMutation.mutate(data);
    }
  };

  const handleMemberSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      campaignId: currentCampaign.id,
      name: formData.get('name') as string,
      role: formData.get('role') as string,
      title: formData.get('title') as string || null,
      phone: formData.get('phone') as string || null,
      email: formData.get('email') as string || null,
      department: formData.get('department') as string || null,
      teamId: formData.get('teamId') as string || null,
      isLeader: formData.get('isLeader') === 'on',
      status: formData.get('status') as string || 'active',
      notes: formData.get('notes') as string || null,
    };

    if (editingMember) {
      updateMemberMutation.mutate({ id: editingMember.id, data });
    } else {
      createMemberMutation.mutate(data);
    }
  };

  const departments = Array.from(new Set(members.map(m => m.department).filter(Boolean)));
  
  const departmentChartData = stats?.byDepartment.map((d, i) => ({
    name: d.department,
    value: d.count,
    fill: TEAM_COLORS[i % TEAM_COLORS.length],
  })) || [];

  return (
    <div className="space-y-6" id="organization-content">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Users className="w-8 h-8 text-purple-400" />
            조직 관리
          </h1>
          <p className="text-slate-400 mt-1">
            선거 캠프 조직원을 체계적으로 관리하세요 · 총 {members.length}명
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ExportDropdown
            data={exportData}
            filename={`조직명부_${format(new Date(), 'yyyyMMdd')}`}
            printId="organization-content"
            printTitle="선거캠프 조직 명부"
          />
          <button
            onClick={() => {
              setEditingTeam(null);
              setIsTeamModalOpen(true);
            }}
            className="btn-secondary flex items-center gap-2"
          >
            <Building className="w-5 h-5" />
            팀 추가
          </button>
          <button
            onClick={() => {
              setEditingMember(null);
              setIsMemberModalOpen(true);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            조직원 추가
          </button>
        </div>
      </div>

      {/* 통계 카드 */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">전체 인원</p>
                <p className="text-2xl font-bold text-white">{stats.totalMembers}명</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center">
                <UserCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">활동 인원</p>
                <p className="text-2xl font-bold text-white">{stats.activeMembers}명</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
                <Building className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">팀 수</p>
                <p className="text-2xl font-bold text-white">{stats.teams}개</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
                <Star className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">리더</p>
                <p className="text-2xl font-bold text-white">{stats.leaders}명</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* 팀 목록 */}
      {teams.length > 0 && (
        <Card>
          <h2 className="text-lg font-semibold text-white mb-4">팀 현황</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {teams.map((team, index) => {
              const teamMembers = members.filter(m => m.teamId === team.id);
              return (
                <div
                  key={team.id}
                  className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 hover:border-slate-600 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: team.color || TEAM_COLORS[index % TEAM_COLORS.length] }}
                    />
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          setEditingTeam(team);
                          setIsTeamModalOpen(true);
                        }}
                        className="p-1 text-slate-400 hover:text-white"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('이 팀을 삭제하시겠습니까?')) {
                            deleteTeamMutation.mutate(team.id);
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-medium text-white">{team.name}</h3>
                  <p className="text-sm text-slate-400">{teamMembers.length}명</p>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* 필터 및 뷰 모드 */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="이름, 역할, 연락처로 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-10"
          />
        </div>
        <select
          value={filterTeam}
          onChange={(e) => setFilterTeam(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">모든 팀</option>
          {teams.map(team => (
            <option key={team.id} value={team.id}>{team.name}</option>
          ))}
        </select>
        <select
          value={filterDepartment}
          onChange={(e) => setFilterDepartment(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">모든 부서</option>
          {DEPARTMENTS.map(dept => (
            <option key={dept} value={dept}>{dept}</option>
          ))}
        </select>
        <div className="flex gap-1 bg-slate-800 rounded-lg p-1">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded ${viewMode === 'grid' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded ${viewMode === 'list' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 조직원 목록 */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredMembers.length === 0 ? (
            <div className="col-span-full">
              <Empty title="조직원이 없습니다" description="새 조직원을 등록해보세요" />
            </div>
          ) : (
            filteredMembers.map((member, index) => {
              const team = teams.find(t => t.id === member.teamId);
              return (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.02 }}
                >
                  <Card className="h-full">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center text-white font-semibold">
                        {member.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-white truncate">{member.name}</h3>
                          {member.isLeader && (
                            <Star className="w-4 h-4 text-amber-400 flex-shrink-0" />
                          )}
                        </div>
                        <p className="text-sm text-slate-400">{member.role}</p>
                        {member.department && (
                          <p className="text-xs text-slate-500">{member.department}</p>
                        )}
                      </div>
                    </div>

                    {(member.phone || member.email) && (
                      <div className="mt-4 pt-4 border-t border-slate-700 space-y-2">
                        {member.phone && (
                          <div className="flex items-center gap-2 text-sm text-slate-300">
                            <Phone className="w-4 h-4 text-slate-400" />
                            {member.phone}
                          </div>
                        )}
                        {member.email && (
                          <div className="flex items-center gap-2 text-sm text-slate-300 truncate">
                            <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
                            <span className="truncate">{member.email}</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-700">
                      {team ? (
                        <span className="text-xs px-2 py-1 rounded-full bg-slate-700 text-slate-300">
                          {team.name}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">미배정</span>
                      )}
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            setEditingMember(member);
                            setIsMemberModalOpen(true);
                          }}
                          className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('이 조직원을 삭제하시겠습니까?')) {
                              deleteMemberMutation.mutate(member.id);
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
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left border-b border-slate-700">
                  <th className="pb-3 text-sm font-medium text-slate-400">이름</th>
                  <th className="pb-3 text-sm font-medium text-slate-400">역할</th>
                  <th className="pb-3 text-sm font-medium text-slate-400">부서</th>
                  <th className="pb-3 text-sm font-medium text-slate-400">팀</th>
                  <th className="pb-3 text-sm font-medium text-slate-400">연락처</th>
                  <th className="pb-3 text-sm font-medium text-slate-400">상태</th>
                  <th className="pb-3 text-sm font-medium text-slate-400 text-right">작업</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((member) => {
                  const team = teams.find(t => t.id === member.teamId);
                  return (
                    <tr key={member.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center text-white text-sm font-medium">
                            {member.name.charAt(0)}
                          </div>
                          <span className="text-white font-medium">{member.name}</span>
                          {member.isLeader && <Star className="w-4 h-4 text-amber-400" />}
                        </div>
                      </td>
                      <td className="py-4 text-slate-300">{member.role}</td>
                      <td className="py-4 text-slate-400">{member.department || '-'}</td>
                      <td className="py-4 text-slate-400">{team?.name || '-'}</td>
                      <td className="py-4 text-slate-400">{member.phone || '-'}</td>
                      <td className="py-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          member.status === 'active' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-500/20 text-slate-400'
                        }`}>
                          {member.status === 'active' ? '활동' : '비활동'}
                        </span>
                      </td>
                      <td className="py-4 text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => {
                              setEditingMember(member);
                              setIsMemberModalOpen(true);
                            }}
                            className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('이 조직원을 삭제하시겠습니까?')) {
                                deleteMemberMutation.mutate(member.id);
                              }
                            }}
                            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* 팀 모달 */}
      <Modal
        isOpen={isTeamModalOpen}
        onClose={() => {
          setIsTeamModalOpen(false);
          setEditingTeam(null);
        }}
        title={editingTeam ? '팀 수정' : '새 팀 추가'}
      >
        <form onSubmit={handleTeamSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">팀 이름</label>
            <input
              type="text"
              name="name"
              defaultValue={editingTeam?.name}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">설명</label>
            <textarea
              name="description"
              defaultValue={editingTeam?.description || ''}
              className="input-field"
              rows={3}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">팀 색상</label>
            <input
              type="color"
              name="color"
              defaultValue={editingTeam?.color || '#3b82f6'}
              className="w-full h-10 rounded-lg cursor-pointer"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsTeamModalOpen(false);
                setEditingTeam(null);
              }}
              className="flex-1 btn-secondary"
            >
              취소
            </button>
            <button type="submit" className="flex-1 btn-primary">
              {editingTeam ? '수정' : '추가'}
            </button>
          </div>
        </form>
      </Modal>

      {/* 조직원 모달 */}
      <Modal
        isOpen={isMemberModalOpen}
        onClose={() => {
          setIsMemberModalOpen(false);
          setEditingMember(null);
        }}
        title={editingMember ? '조직원 수정' : '새 조직원 추가'}
        size="lg"
      >
        <form onSubmit={handleMemberSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">이름 *</label>
              <input
                type="text"
                name="name"
                defaultValue={editingMember?.name}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">역할 *</label>
              <select
                name="role"
                defaultValue={editingMember?.role || '팀원'}
                className="input-field"
                required
              >
                {ROLES.map(role => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">직책</label>
              <input
                type="text"
                name="title"
                defaultValue={editingMember?.title || ''}
                className="input-field"
                placeholder="예: 대변인"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">부서</label>
              <select
                name="department"
                defaultValue={editingMember?.department || ''}
                className="input-field"
              >
                <option value="">선택</option>
                {DEPARTMENTS.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">연락처</label>
              <input
                type="tel"
                name="phone"
                defaultValue={editingMember?.phone || ''}
                className="input-field"
                placeholder="010-0000-0000"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">이메일</label>
              <input
                type="email"
                name="email"
                defaultValue={editingMember?.email || ''}
                className="input-field"
                placeholder="email@example.com"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">소속 팀</label>
              <select
                name="teamId"
                defaultValue={editingMember?.teamId || ''}
                className="input-field"
              >
                <option value="">미배정</option>
                {teams.map(team => (
                  <option key={team.id} value={team.id}>{team.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">상태</label>
              <select
                name="status"
                defaultValue={editingMember?.status || 'active'}
                className="input-field"
              >
                <option value="active">활동</option>
                <option value="inactive">비활동</option>
              </select>
            </div>
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                name="isLeader"
                defaultChecked={editingMember?.isLeader}
                className="rounded"
              />
              리더 역할
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">메모</label>
            <textarea
              name="notes"
              defaultValue={editingMember?.notes || ''}
              className="input-field"
              rows={2}
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsMemberModalOpen(false);
                setEditingMember(null);
              }}
              className="flex-1 btn-secondary"
            >
              취소
            </button>
            <button type="submit" className="flex-1 btn-primary">
              {editingMember ? '수정' : '추가'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

