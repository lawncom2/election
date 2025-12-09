import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Plus,
  Edit2,
  Trash2,
  Mic,
  Newspaper,
  Share2,
  Image,
  FileImage,
  Video,
  Search,
  Filter,
  Eye,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  Copy,
  Send,
} from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import ExportDropdown from '../components/ExportDropdown';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { Content, ContentTemplate } from '../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const CONTENT_TYPES = [
  { value: 'speech', label: '연설문', icon: Mic, color: 'from-purple-500 to-purple-700' },
  { value: 'press_release', label: '보도자료', icon: Newspaper, color: 'from-blue-500 to-blue-700' },
  { value: 'social_media', label: '소셜미디어', icon: Share2, color: 'from-cyan-500 to-cyan-700' },
  { value: 'poster', label: '포스터', icon: Image, color: 'from-red-500 to-red-700' },
  { value: 'leaflet', label: '리플렛', icon: FileImage, color: 'from-emerald-500 to-emerald-700' },
  { value: 'video_script', label: '영상 스크립트', icon: Video, color: 'from-amber-500 to-amber-700' },
];

const STATUS_OPTIONS = [
  { value: 'draft', label: '초안', color: 'bg-slate-500', textColor: 'text-slate-400' },
  { value: 'review', label: '검토중', color: 'bg-amber-500', textColor: 'text-amber-400' },
  { value: 'approved', label: '승인됨', color: 'bg-blue-500', textColor: 'text-blue-400' },
  { value: 'published', label: '발행됨', color: 'bg-emerald-500', textColor: 'text-emerald-400' },
];

const CHANNELS = [
  '페이스북',
  '인스타그램',
  '트위터/X',
  '유튜브',
  '네이버 블로그',
  '카카오톡',
  '언론사',
  '기타',
];

export default function Contents() {
  const { currentCampaign } = useCampaign();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [editingContent, setEditingContent] = useState<Content | null>(null);
  const [viewingContent, setViewingContent] = useState<Content | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Queries
  const { data: contents = [], isLoading } = useQuery({
    queryKey: ['contents', currentCampaign?.id],
    queryFn: () => currentCampaign ? api.getContents(currentCampaign.id) : [],
    enabled: !!currentCampaign,
  });

  const { data: stats } = useQuery({
    queryKey: ['content-stats', currentCampaign?.id],
    queryFn: () => currentCampaign ? api.getContentStats(currentCampaign.id) : null,
    enabled: !!currentCampaign,
  });

  const { data: templates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.getTemplates(),
  });

  // Export data
  const exportData = useMemo(() => contents.map(c => ({
    제목: c.title,
    유형: CONTENT_TYPES.find(t => t.value === c.type)?.label || c.type,
    상태: STATUS_OPTIONS.find(s => s.value === c.status)?.label || c.status,
    채널: c.channel || '',
    대상: c.targetAudience || '',
    생성일: format(new Date(c.createdAt), 'yyyy-MM-dd'),
    발행일: c.publishedAt ? format(new Date(c.publishedAt), 'yyyy-MM-dd') : '',
  })), [contents]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: api.createContent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contents'] });
      queryClient.invalidateQueries({ queryKey: ['content-stats'] });
      toast.success('콘텐츠가 생성되었습니다.');
      setIsModalOpen(false);
    },
    onError: () => toast.error('콘텐츠 생성에 실패했습니다.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Content> }) =>
      api.updateContent(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contents'] });
      queryClient.invalidateQueries({ queryKey: ['content-stats'] });
      toast.success('콘텐츠가 수정되었습니다.');
      setIsModalOpen(false);
      setEditingContent(null);
    },
    onError: () => toast.error('콘텐츠 수정에 실패했습니다.'),
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteContent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contents'] });
      queryClient.invalidateQueries({ queryKey: ['content-stats'] });
      toast.success('콘텐츠가 삭제되었습니다.');
    },
    onError: () => toast.error('콘텐츠 삭제에 실패했습니다.'),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.updateContentStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contents'] });
      queryClient.invalidateQueries({ queryKey: ['content-stats'] });
      toast.success('상태가 변경되었습니다.');
    },
    onError: () => toast.error('상태 변경에 실패했습니다.'),
  });

  if (!currentCampaign) {
    return <Empty title="캠페인을 선택해주세요" description="콘텐츠 관리를 위해 먼저 캠페인을 선택해주세요." />;
  }

  if (isLoading) {
    return <PageLoading />;
  }

  const filteredContents = contents.filter(content => {
    const matchesSearch = 
      content.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      content.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = !filterType || content.type === filterType;
    const matchesStatus = !filterStatus || content.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const tagsInput = formData.get('tags') as string;
    
    const data = {
      campaignId: currentCampaign.id,
      title: formData.get('title') as string,
      type: formData.get('type') as string,
      category: formData.get('category') as string || null,
      content: formData.get('content') as string,
      targetAudience: formData.get('targetAudience') as string || null,
      channel: formData.get('channel') as string || null,
      scheduledAt: formData.get('scheduledAt') as string || null,
      status: formData.get('status') as string,
      tags: tagsInput ? JSON.stringify(tagsInput.split(',').map(t => t.trim())) : null,
      createdBy: formData.get('createdBy') as string || null,
    };

    if (editingContent) {
      updateMutation.mutate({ id: editingContent.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast.success('클립보드에 복사되었습니다.');
  };

  const chartData = stats?.byType.map(t => ({
    name: CONTENT_TYPES.find(ct => ct.value === t.type)?.label || t.type,
    count: t.count,
  })) || [];

  return (
    <div className="space-y-6" id="contents-page">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <FileText className="w-8 h-8 text-cyan-400" />
            콘텐츠 제작
          </h1>
          <p className="text-slate-400 mt-1">
            선거 홍보 콘텐츠를 제작하고 관리하세요 · 총 {contents.length}개
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ExportDropdown
            data={exportData}
            filename={`콘텐츠목록_${format(new Date(), 'yyyyMMdd')}`}
            printId="contents-page"
            printTitle="콘텐츠 목록"
          />
          <button
            onClick={() => {
              setEditingContent(null);
              setIsModalOpen(true);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            콘텐츠 생성
          </button>
        </div>
      </div>

      {/* 통계 카드 */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-cyan-700 flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">전체 콘텐츠</p>
                <p className="text-2xl font-bold text-white">{stats.total}개</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">발행됨</p>
                <p className="text-2xl font-bold text-white">{stats.published}개</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">검토 대기</p>
                <p className="text-2xl font-bold text-white">{stats.review}개</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-500 to-slate-700 flex items-center justify-center">
                <Edit2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-400">초안</p>
                <p className="text-2xl font-bold text-white">{stats.drafts}개</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* 유형별 차트 */}
      {chartData.length > 0 && (
        <Card>
          <h2 className="text-lg font-semibold text-white mb-4">유형별 콘텐츠</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
              <XAxis type="number" stroke="#64748b" />
              <YAxis type="category" dataKey="name" stroke="#64748b" width={100} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '0.5rem',
                }}
              />
              <Bar dataKey="count" fill="#06b6d4" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* 필터 */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="제목 또는 내용으로 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-10"
          />
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">모든 유형</option>
          {CONTENT_TYPES.map(type => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">모든 상태</option>
          {STATUS_OPTIONS.map(status => (
            <option key={status.value} value={status.value}>{status.label}</option>
          ))}
        </select>
      </div>

      {/* 콘텐츠 목록 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredContents.length === 0 ? (
          <div className="col-span-2">
            <Empty title="콘텐츠가 없습니다" description="새 콘텐츠를 생성해보세요" />
          </div>
        ) : (
          filteredContents.map((content, index) => {
            const type = CONTENT_TYPES.find(t => t.value === content.type);
            const status = STATUS_OPTIONS.find(s => s.value === content.status);
            const TypeIcon = type?.icon || FileText;

            return (
              <motion.div
                key={content.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <Card className="h-full flex flex-col">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${type?.color || 'from-slate-500 to-slate-700'} flex items-center justify-center`}>
                        <TypeIcon className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-white line-clamp-1">{content.title}</h3>
                        <p className="text-xs text-slate-400">{type?.label}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full ${status?.color} text-white`}>
                      {status?.label}
                    </span>
                  </div>

                  <p className="text-sm text-slate-300 line-clamp-2 flex-1 mb-4">
                    {content.content.replace(/[#*_]/g, '').substring(0, 150)}...
                  </p>

                  <div className="flex items-center gap-4 text-xs text-slate-400 mb-4">
                    {content.channel && (
                      <span className="flex items-center gap-1">
                        <Share2 className="w-3.5 h-3.5" />
                        {content.channel}
                      </span>
                    )}
                    {content.targetAudience && (
                      <span className="truncate">{content.targetAudience}</span>
                    )}
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {format(new Date(content.createdAt), 'MM.dd')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-700">
                    <select
                      value={content.status}
                      onChange={(e) => updateStatusMutation.mutate({ id: content.id, status: e.target.value })}
                      className="text-xs bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-slate-300"
                    >
                      {STATUS_OPTIONS.map(s => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          setViewingContent(content);
                          setIsViewModalOpen(true);
                        }}
                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                        title="보기"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => copyToClipboard(content.content)}
                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                        title="복사"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setEditingContent(content);
                          setIsModalOpen(true);
                        }}
                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg"
                        title="수정"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('이 콘텐츠를 삭제하시겠습니까?')) {
                            deleteMutation.mutate(content.id);
                          }
                        }}
                        className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg"
                        title="삭제"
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

      {/* 생성/수정 모달 */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingContent(null);
        }}
        title={editingContent ? '콘텐츠 수정' : '새 콘텐츠 생성'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">제목 *</label>
              <input
                type="text"
                name="title"
                defaultValue={editingContent?.title}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">유형 *</label>
              <select
                name="type"
                defaultValue={editingContent?.type || 'speech'}
                className="input-field"
                required
              >
                {CONTENT_TYPES.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">내용 *</label>
            <textarea
              name="content"
              defaultValue={editingContent?.content}
              className="input-field min-h-[250px] font-mono text-sm"
              placeholder="콘텐츠 내용을 작성하세요..."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">대상 청중</label>
              <input
                type="text"
                name="targetAudience"
                defaultValue={editingContent?.targetAudience || ''}
                className="input-field"
                placeholder="예: 20-30대 청년층"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">배포 채널</label>
              <select
                name="channel"
                defaultValue={editingContent?.channel || ''}
                className="input-field"
              >
                <option value="">선택</option>
                {CHANNELS.map(ch => (
                  <option key={ch} value={ch}>{ch}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">배포 예정일</label>
              <input
                type="datetime-local"
                name="scheduledAt"
                defaultValue={editingContent?.scheduledAt?.slice(0, 16)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">상태</label>
              <select
                name="status"
                defaultValue={editingContent?.status || 'draft'}
                className="input-field"
              >
                {STATUS_OPTIONS.map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">태그</label>
              <input
                type="text"
                name="tags"
                defaultValue={editingContent?.tags ? JSON.parse(editingContent.tags).join(', ') : ''}
                className="input-field"
                placeholder="쉼표로 구분 (예: 청년, 일자리)"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">작성자</label>
              <input
                type="text"
                name="createdBy"
                defaultValue={editingContent?.createdBy || ''}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingContent(null);
              }}
              className="flex-1 btn-secondary"
            >
              취소
            </button>
            <button type="submit" className="flex-1 btn-primary">
              {editingContent ? '수정' : '생성'}
            </button>
          </div>
        </form>
      </Modal>

      {/* 상세 보기 모달 */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setViewingContent(null);
        }}
        title={viewingContent?.title || '콘텐츠 상세'}
        size="lg"
      >
        {viewingContent && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 text-xs rounded-full ${STATUS_OPTIONS.find(s => s.value === viewingContent.status)?.color} text-white`}>
                  {STATUS_OPTIONS.find(s => s.value === viewingContent.status)?.label}
                </span>
                <span className="text-sm text-slate-400">
                  {CONTENT_TYPES.find(t => t.value === viewingContent.type)?.label}
                </span>
              </div>
              <button
                onClick={() => copyToClipboard(viewingContent.content)}
                className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"
              >
                <Copy className="w-4 h-4" />
                복사
              </button>
            </div>

            <div className="bg-slate-800/50 rounded-xl p-6 max-h-[400px] overflow-y-auto">
              <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap">
                {viewingContent.content}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              {viewingContent.targetAudience && (
                <div>
                  <span className="text-slate-400">대상 청중:</span>
                  <span className="text-white ml-2">{viewingContent.targetAudience}</span>
                </div>
              )}
              {viewingContent.channel && (
                <div>
                  <span className="text-slate-400">배포 채널:</span>
                  <span className="text-white ml-2">{viewingContent.channel}</span>
                </div>
              )}
              <div>
                <span className="text-slate-400">생성일:</span>
                <span className="text-white ml-2">
                  {format(new Date(viewingContent.createdAt), 'yyyy년 M월 d일 HH:mm', { locale: ko })}
                </span>
              </div>
              {viewingContent.publishedAt && (
                <div>
                  <span className="text-slate-400">발행일:</span>
                  <span className="text-white ml-2">
                    {format(new Date(viewingContent.publishedAt), 'yyyy년 M월 d일 HH:mm', { locale: ko })}
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={() => {
                  setIsViewModalOpen(false);
                  setViewingContent(null);
                }}
                className="flex-1 btn-secondary"
              >
                닫기
              </button>
              <button
                onClick={() => {
                  setIsViewModalOpen(false);
                  setEditingContent(viewingContent);
                  setIsModalOpen(true);
                }}
                className="flex-1 btn-primary"
              >
                수정하기
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

