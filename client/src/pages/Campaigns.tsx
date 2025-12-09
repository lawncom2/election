import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Plus, Pencil, Trash2, Vote } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { Campaign } from '../types';

const electionTypes = [
  '시장', '도지사', '구청장', '군수', '시의원', '도의원', '구의원', '교육감'
];

const statusLabels: Record<string, string> = {
  preparing: '준비 중',
  active: '진행 중',
  completed: '완료',
};

const statusColors: Record<string, string> = {
  preparing: 'badge-warning',
  active: 'badge-success',
  completed: 'badge-info',
};

export default function Campaigns() {
  const queryClient = useQueryClient();
  const { setCurrentCampaign } = useCampaign();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    candidate: '',
    party: '',
    region: '',
    electionType: '시장',
    electionDate: '2026-06-03',
    slogan: '',
    description: '',
  });

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['campaigns'],
    queryFn: api.getCampaigns,
  });

  const createMutation = useMutation({
    mutationFn: api.createCampaign,
    onSuccess: (newCampaign) => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      setCurrentCampaign(newCampaign);
      setIsModalOpen(false);
      resetForm();
      toast.success('캠페인이 생성되었습니다.');
    },
    onError: () => {
      toast.error('캠페인 생성에 실패했습니다.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Campaign> }) =>
      api.updateCampaign(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      setIsModalOpen(false);
      setEditingCampaign(null);
      resetForm();
      toast.success('캠페인이 수정되었습니다.');
    },
    onError: () => {
      toast.error('캠페인 수정에 실패했습니다.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteCampaign,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success('캠페인이 삭제되었습니다.');
    },
    onError: () => {
      toast.error('캠페인 삭제에 실패했습니다.');
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      candidate: '',
      party: '',
      region: '',
      electionType: '시장',
      electionDate: '2026-06-03',
      slogan: '',
      description: '',
    });
  };

  const handleEdit = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    setFormData({
      name: campaign.name,
      candidate: campaign.candidate,
      party: campaign.party || '',
      region: campaign.region,
      electionType: campaign.electionType,
      electionDate: campaign.electionDate.split('T')[0],
      slogan: campaign.slogan || '',
      description: campaign.description || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCampaign) {
      updateMutation.mutate({ id: editingCampaign.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('정말 이 캠페인을 삭제하시겠습니까?')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) {
    return <PageLoading />;
  }

  return (
    <div className="space-y-8">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">캠페인 관리</h1>
          <p className="text-slate-400 mt-1">선거 캠페인을 생성하고 관리합니다</p>
        </div>
        <button
          onClick={() => {
            setEditingCampaign(null);
            resetForm();
            setIsModalOpen(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          새 캠페인
        </button>
      </div>

      {/* 캠페인 목록 */}
      {campaigns.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((campaign, index) => (
            <motion.div
              key={campaign.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card hover className="relative overflow-hidden">
                <div className="absolute top-4 right-4">
                  <span className={`badge ${statusColors[campaign.status]}`}>
                    {statusLabels[campaign.status]}
                  </span>
                </div>

                <div className="flex items-start gap-4 mb-4">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center flex-shrink-0">
                    <Vote className="w-7 h-7 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-white truncate">{campaign.name}</h3>
                    <p className="text-slate-400 text-sm">{campaign.candidate}</p>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">지역</span>
                    <span className="text-white">{campaign.region}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">선거 유형</span>
                    <span className="text-white">{campaign.electionType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">선거일</span>
                    <span className="text-white">
                      {campaign.electionDate ? format(new Date(campaign.electionDate), 'yyyy.MM.dd') : ''}
                    </span>
                  </div>
                  {campaign.party && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">소속 정당</span>
                      <span className="text-white">{campaign.party}</span>
                    </div>
                  )}
                </div>

                {campaign.slogan && (
                  <p className="mt-4 text-sm text-blue-400 italic">"{campaign.slogan}"</p>
                )}

                <div className="flex gap-2 mt-6 pt-4 border-t border-slate-700/50">
                  <button
                    onClick={() => setCurrentCampaign(campaign)}
                    className="flex-1 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors"
                  >
                    선택
                  </button>
                  <button
                    onClick={() => handleEdit(campaign)}
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(campaign.id)}
                    className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      ) : (
        <Empty
          title="등록된 캠페인이 없습니다"
          description="새 캠페인을 만들어 선거 준비를 시작하세요."
          action={
            <button onClick={() => setIsModalOpen(true)} className="btn-primary">
              첫 캠페인 만들기
            </button>
          }
        />
      )}

      {/* 캠페인 생성/수정 모달 */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingCampaign(null);
          resetForm();
        }}
        title={editingCampaign ? '캠페인 수정' : '새 캠페인 만들기'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="input-label">캠페인 이름 *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input-field"
                placeholder="예: 2026 OO시장 선거 캠페인"
                required
              />
            </div>
            <div>
              <label className="input-label">후보자 이름 *</label>
              <input
                type="text"
                value={formData.candidate}
                onChange={(e) => setFormData({ ...formData, candidate: e.target.value })}
                className="input-field"
                placeholder="후보자 성명"
                required
              />
            </div>
            <div>
              <label className="input-label">지역 *</label>
              <input
                type="text"
                value={formData.region}
                onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                className="input-field"
                placeholder="예: 서울특별시 강남구"
                required
              />
            </div>
            <div>
              <label className="input-label">선거 유형 *</label>
              <select
                value={formData.electionType}
                onChange={(e) => setFormData({ ...formData, electionType: e.target.value })}
                className="select-field"
                required
              >
                {electionTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">선거일 *</label>
              <input
                type="date"
                value={formData.electionDate}
                onChange={(e) => setFormData({ ...formData, electionDate: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="input-label">소속 정당</label>
              <input
                type="text"
                value={formData.party}
                onChange={(e) => setFormData({ ...formData, party: e.target.value })}
                className="input-field"
                placeholder="무소속인 경우 비워두세요"
              />
            </div>
          </div>

          <div>
            <label className="input-label">슬로건</label>
            <input
              type="text"
              value={formData.slogan}
              onChange={(e) => setFormData({ ...formData, slogan: e.target.value })}
              className="input-field"
              placeholder="캠페인 슬로건"
            />
          </div>

          <div>
            <label className="input-label">설명</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input-field min-h-[100px]"
              placeholder="캠페인에 대한 설명"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingCampaign(null);
                resetForm();
              }}
              className="btn-secondary"
            >
              취소
            </button>
            <button type="submit" className="btn-primary">
              {editingCampaign ? '수정' : '생성'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

