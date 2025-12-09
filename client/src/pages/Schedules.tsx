import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, Pencil, Trash2, Calendar, MapPin, Clock, 
  ChevronLeft, ChevronRight, List, Grid3X3, Filter,
  CheckCircle, XCircle, AlertTriangle
} from 'lucide-react';
import { 
  format, isAfter, isBefore, startOfDay, 
  startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, 
  isSameDay, addMonths, subMonths, getDay
} from 'date-fns';
import { ko } from 'date-fns/locale';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import ExportDropdown from '../components/ExportDropdown';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { Schedule } from '../types';

const scheduleTypes = [
  { value: 'rally', label: '유세/집회', color: 'bg-blue-500' },
  { value: 'meeting', label: '회의/미팅', color: 'bg-purple-500' },
  { value: 'media', label: '미디어/인터뷰', color: 'bg-pink-500' },
  { value: 'deadline', label: '마감일', color: 'bg-red-500' },
  { value: 'event', label: '행사', color: 'bg-amber-500' },
  { value: 'other', label: '기타', color: 'bg-slate-500' },
];

const priorities = [
  { value: 'low', label: '낮음', color: 'bg-slate-500', textColor: 'text-slate-400' },
  { value: 'medium', label: '보통', color: 'bg-blue-500', textColor: 'text-blue-400' },
  { value: 'high', label: '높음', color: 'bg-amber-500', textColor: 'text-amber-400' },
  { value: 'critical', label: '긴급', color: 'bg-red-500', textColor: 'text-red-400' },
];

const statusOptions = [
  { value: 'scheduled', label: '예정', color: 'badge-info' },
  { value: 'completed', label: '완료', color: 'badge-success' },
  { value: 'cancelled', label: '취소', color: 'badge-danger' },
];

type ViewMode = 'list' | 'calendar';
type FilterType = 'all' | 'upcoming' | 'past';

export default function Schedules() {
  const queryClient = useQueryClient();
  const { currentCampaign } = useCampaign();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [filter, setFilter] = useState<FilterType>('upcoming');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedPriority, setSelectedPriority] = useState<string>('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    startTime: '',
    endTime: '',
    type: 'rally',
    priority: 'medium',
    status: 'scheduled',
  });

  const { data: schedules = [], isLoading } = useQuery({
    queryKey: ['schedules', currentCampaign?.id],
    queryFn: () => currentCampaign ? api.getSchedules(currentCampaign.id) : [],
    enabled: !!currentCampaign,
  });

  const createMutation = useMutation({
    mutationFn: api.createSchedule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setIsModalOpen(false);
      resetForm();
      toast.success('일정이 등록되었습니다.');
    },
    onError: () => toast.error('일정 등록에 실패했습니다.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Schedule> }) =>
      api.updateSchedule(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setIsModalOpen(false);
      setEditingSchedule(null);
      resetForm();
      toast.success('일정이 수정되었습니다.');
    },
    onError: () => toast.error('일정 수정에 실패했습니다.'),
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteSchedule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('일정이 삭제되었습니다.');
    },
    onError: () => toast.error('일정 삭제에 실패했습니다.'),
  });

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      location: '',
      startTime: '',
      endTime: '',
      type: 'rally',
      priority: 'medium',
      status: 'scheduled',
    });
  };

  const handleEdit = (schedule: Schedule) => {
    setEditingSchedule(schedule);
    setFormData({
      title: schedule.title,
      description: schedule.description || '',
      location: schedule.location || '',
      startTime: schedule.startTime.slice(0, 16),
      endTime: schedule.endTime?.slice(0, 16) || '',
      type: schedule.type,
      priority: schedule.priority,
      status: schedule.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCampaign) return;

    const data = {
      ...formData,
      campaignId: currentCampaign.id,
      endTime: formData.endTime || undefined,
    };

    if (editingSchedule) {
      updateMutation.mutate({ id: editingSchedule.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleStatusChange = (schedule: Schedule, newStatus: string) => {
    updateMutation.mutate({ 
      id: schedule.id, 
      data: { status: newStatus } 
    });
  };

  // 필터링된 일정
  const filteredSchedules = useMemo(() => {
    return schedules.filter((s) => {
      const today = startOfDay(new Date());
      const scheduleDate = startOfDay(new Date(s.startTime));
      
      // 시간 필터
      let timeMatch = true;
      if (filter === 'upcoming') timeMatch = !isBefore(scheduleDate, today);
      if (filter === 'past') timeMatch = isBefore(scheduleDate, today);
      
      // 유형 필터
      const typeMatch = !selectedType || s.type === selectedType;
      
      // 우선순위 필터
      const priorityMatch = !selectedPriority || s.priority === selectedPriority;
      
      return timeMatch && typeMatch && priorityMatch;
    }).sort((a, b) => {
      const dateA = new Date(a.startTime);
      const dateB = new Date(b.startTime);
      return filter === 'past' ? dateB.getTime() - dateA.getTime() : dateA.getTime() - dateB.getTime();
    });
  }, [schedules, filter, selectedType, selectedPriority]);

  // 캘린더 데이터
  const calendarDays = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start, end });
    
    // 첫 주 시작 요일에 맞춰 빈 날짜 추가
    const startDay = getDay(start);
    const prefixDays = Array(startDay).fill(null);
    
    return [...prefixDays, ...days];
  }, [currentMonth]);

  const getSchedulesForDay = (day: Date) => {
    return schedules.filter(s => s.startTime && isSameDay(new Date(s.startTime), day));
  };

  // 내보내기용 데이터
  const exportData = filteredSchedules.map(s => ({
    제목: s.title,
    유형: scheduleTypes.find(t => t.value === s.type)?.label || s.type,
    시작일시: s.startTime ? format(new Date(s.startTime), 'yyyy-MM-dd HH:mm') : '',
    종료일시: s.endTime ? format(new Date(s.endTime), 'yyyy-MM-dd HH:mm') : '',
    장소: s.location || '',
    우선순위: priorities.find(p => p.value === s.priority)?.label || s.priority,
    상태: statusOptions.find(st => st.value === s.status)?.label || s.status,
    설명: s.description || '',
  }));

  if (!currentCampaign) {
    return <Empty title="캠페인을 선택해주세요" />;
  }

  if (isLoading) {
    return <PageLoading />;
  }

  return (
    <div className="space-y-6" id="schedules-content">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Calendar className="w-8 h-8 text-blue-400" />
            일정 관리
          </h1>
          <p className="text-slate-400 mt-1">
            선거 일정과 이벤트를 관리합니다 · 총 {schedules.length}개
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ExportDropdown
            data={exportData}
            filename={`일정_${format(new Date(), 'yyyyMMdd')}`}
            printId="schedules-content"
            printTitle="일정 목록"
          />
          <button
            onClick={() => {
              setEditingSchedule(null);
              resetForm();
              setIsModalOpen(true);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            일정 추가
          </button>
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="text-center">
          <p className="text-3xl font-bold text-blue-400">{schedules.filter(s => s.status === 'scheduled').length}</p>
          <p className="text-sm text-slate-400">예정된 일정</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-emerald-400">{schedules.filter(s => s.status === 'completed').length}</p>
          <p className="text-sm text-slate-400">완료된 일정</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-red-400">{schedules.filter(s => s.priority === 'critical').length}</p>
          <p className="text-sm text-slate-400">긴급 일정</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-amber-400">{schedules.filter(s => s.type === 'deadline').length}</p>
          <p className="text-sm text-slate-400">마감일</p>
        </Card>
      </div>

      {/* 필터 및 뷰 모드 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {/* 시간 필터 */}
          {[
            { value: 'upcoming', label: '예정된 일정' },
            { value: 'past', label: '지난 일정' },
            { value: 'all', label: '전체' },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setFilter(item.value as FilterType)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === item.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
          
          {/* 유형 필터 */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="select-field w-32 text-sm"
          >
            <option value="">모든 유형</option>
            {scheduleTypes.map((type) => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>

          {/* 우선순위 필터 */}
          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="select-field w-32 text-sm"
          >
            <option value="">모든 우선순위</option>
            {priorities.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>

        {/* 뷰 모드 토글 */}
        <div className="flex items-center gap-1 bg-slate-800 rounded-lg p-1">
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            <List className="w-5 h-5" />
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`p-2 rounded-lg transition-colors ${viewMode === 'calendar' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            <Grid3X3 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 캘린더 뷰 */}
      {viewMode === 'calendar' && (
        <Card>
          {/* 캘린더 헤더 */}
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-slate-400" />
            </button>
            <h2 className="text-xl font-bold text-white">
              {format(currentMonth, 'yyyy년 M월', { locale: ko })}
            </h2>
            <button
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-slate-400" />
            </button>
          </div>

          {/* 요일 헤더 */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['일', '월', '화', '수', '목', '금', '토'].map((day, i) => (
              <div key={day} className={`text-center py-2 text-sm font-medium ${i === 0 ? 'text-red-400' : i === 6 ? 'text-blue-400' : 'text-slate-400'}`}>
                {day}
              </div>
            ))}
          </div>

          {/* 캘린더 그리드 */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, index) => {
              if (!day) {
                return <div key={`empty-${index}`} className="h-24 bg-slate-800/30 rounded-lg" />;
              }
              
              const daySchedules = getSchedulesForDay(day);
              const isToday = isSameDay(day, new Date());
              const isCurrentMonth = isSameMonth(day, currentMonth);
              
              return (
                <div
                  key={day.toISOString()}
                  className={`h-24 p-2 rounded-lg border transition-colors cursor-pointer hover:border-blue-500/50 ${
                    isToday ? 'bg-blue-500/10 border-blue-500' : 
                    isCurrentMonth ? 'bg-slate-800/50 border-slate-700/50' : 'bg-slate-900/50 border-slate-800'
                  }`}
                >
                  <p className={`text-sm font-medium mb-1 ${
                    isToday ? 'text-blue-400' : isCurrentMonth ? 'text-white' : 'text-slate-600'
                  }`}>
                    {format(day, 'd')}
                  </p>
                  <div className="space-y-1 overflow-hidden">
                    {daySchedules.slice(0, 2).map((schedule) => {
                      const typeInfo = scheduleTypes.find(t => t.value === schedule.type);
                      return (
                        <div
                          key={schedule.id}
                          onClick={() => handleEdit(schedule)}
                          className={`text-xs px-1.5 py-0.5 rounded truncate ${typeInfo?.color} bg-opacity-80 text-white`}
                        >
                          {schedule.title}
                        </div>
                      );
                    })}
                    {daySchedules.length > 2 && (
                      <p className="text-xs text-slate-500">+{daySchedules.length - 2}개 더</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* 리스트 뷰 */}
      {viewMode === 'list' && (
        <>
          {filteredSchedules.length > 0 ? (
            <div className="space-y-4">
              {filteredSchedules.map((schedule, index) => {
                const priority = priorities.find((p) => p.value === schedule.priority);
                const type = scheduleTypes.find((t) => t.value === schedule.type);
                const isPast = isBefore(new Date(schedule.startTime), new Date());

                return (
                  <motion.div
                    key={schedule.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <Card className={`flex items-start gap-6 ${isPast || schedule.status === 'cancelled' ? 'opacity-60' : ''}`}>
                      {/* 날짜 */}
                      <div className="flex-shrink-0 text-center">
                        <div className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center ${type?.color || 'bg-slate-700'}`}>
                          <span className="text-2xl font-bold text-white">
                            {format(new Date(schedule.startTime), 'd')}
                          </span>
                          <span className="text-xs text-white/80">
                            {schedule.startTime ? format(new Date(schedule.startTime), 'MMM', { locale: ko }) : ''}
                          </span>
                        </div>
                      </div>

                      {/* 내용 */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-3">
                          <div className={`w-3 h-3 rounded-full ${priority?.color} mt-1.5 flex-shrink-0`} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h3 className="text-lg font-semibold text-white">{schedule.title}</h3>
                              <span className={`badge ${type?.color} text-white text-xs`}>
                                {type?.label}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-slate-400">
                              <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {format(new Date(schedule.startTime), 'HH:mm')}
                                {schedule.endTime && ` - ${format(new Date(schedule.endTime), 'HH:mm')}`}
                              </span>
                              {schedule.location && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-4 h-4" />
                                  {schedule.location}
                                </span>
                              )}
                              <span className={`${priority?.textColor}`}>
                                {priority?.label} 우선순위
                              </span>
                            </div>
                            {schedule.description && (
                              <p className="mt-2 text-slate-400 text-sm line-clamp-2">{schedule.description}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* 액션 */}
                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        {/* 상태 드롭다운 */}
                        <select
                          value={schedule.status}
                          onChange={(e) => handleStatusChange(schedule, e.target.value)}
                          className={`text-sm rounded-lg px-3 py-1.5 border-0 ${
                            schedule.status === 'completed' ? 'bg-emerald-500/20 text-emerald-400' :
                            schedule.status === 'cancelled' ? 'bg-red-500/20 text-red-400' :
                            'bg-blue-500/20 text-blue-400'
                          }`}
                        >
                          {statusOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                        
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleEdit(schedule)}
                            className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('이 일정을 삭제하시겠습니까?')) {
                                deleteMutation.mutate(schedule.id);
                              }
                            }}
                            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <Empty
              icon={<Calendar className="w-8 h-8 text-slate-500" />}
              title="등록된 일정이 없습니다"
              description="새 일정을 추가하여 캠페인 일정을 관리하세요."
              action={
                <button onClick={() => setIsModalOpen(true)} className="btn-primary">
                  첫 일정 추가하기
                </button>
              }
            />
          )}
        </>
      )}

      {/* 일정 추가/수정 모달 */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingSchedule(null);
          resetForm();
        }}
        title={editingSchedule ? '일정 수정' : '새 일정 추가'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="input-label">제목 *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="input-field"
              placeholder="일정 제목"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">유형 *</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="select-field"
              >
                {scheduleTypes.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">우선순위</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="select-field"
              >
                {priorities.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">시작 시간 *</label>
              <input
                type="datetime-local"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="input-label">종료 시간</label>
              <input
                type="datetime-local"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="input-label">장소</label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="input-field"
              placeholder="장소"
            />
          </div>

          {editingSchedule && (
            <div>
              <label className="input-label">상태</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="select-field"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="input-label">설명</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input-field min-h-[100px]"
              placeholder="상세 내용"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
              취소
            </button>
            <button 
              type="submit" 
              className="btn-primary"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {createMutation.isPending || updateMutation.isPending ? '저장 중...' : editingSchedule ? '수정' : '추가'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
