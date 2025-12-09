import axios from 'axios';
import {
  Campaign,
  Schedule,
  VoterSegment,
  Budget,
  Volunteer,
  Pledge,
  PollResult,
  DashboardData,
  BudgetSummary,
  AIConversation,
  AIType,
  Strategy,
  Milestone,
  Team,
  OrganizationMember,
  OrganizationStats,
  Content,
  ContentTemplate,
  ContentStats,
  ComplianceRule,
  ComplianceCheck,
  ComplianceChecklist,
  ComplianceStatus,
} from '../types';

const client = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const api = {
  // Campaigns
  getCampaigns: async (): Promise<Campaign[]> => {
    const { data } = await client.get('/campaigns');
    return data;
  },
  getCampaign: async (id: string): Promise<Campaign> => {
    const { data } = await client.get(`/campaigns/${id}`);
    return data;
  },
  createCampaign: async (campaign: Partial<Campaign>): Promise<Campaign> => {
    const { data } = await client.post('/campaigns', campaign);
    return data;
  },
  updateCampaign: async (id: string, campaign: Partial<Campaign>): Promise<Campaign> => {
    const { data } = await client.put(`/campaigns/${id}`, campaign);
    return data;
  },
  deleteCampaign: async (id: string): Promise<void> => {
    await client.delete(`/campaigns/${id}`);
  },

  // Dashboard
  getDashboard: async (campaignId: string): Promise<DashboardData> => {
    const { data } = await client.get(`/dashboard/${campaignId}`);
    return data;
  },

  // Schedules
  getSchedules: async (campaignId?: string): Promise<Schedule[]> => {
    const params = campaignId ? { campaignId } : {};
    const { data } = await client.get('/schedules', { params });
    return data;
  },
  getSchedule: async (id: string): Promise<Schedule> => {
    const { data } = await client.get(`/schedules/${id}`);
    return data;
  },
  createSchedule: async (schedule: Partial<Schedule>): Promise<Schedule> => {
    const { data } = await client.post('/schedules', schedule);
    return data;
  },
  updateSchedule: async (id: string, schedule: Partial<Schedule>): Promise<Schedule> => {
    const { data } = await client.put(`/schedules/${id}`, schedule);
    return data;
  },
  deleteSchedule: async (id: string): Promise<void> => {
    await client.delete(`/schedules/${id}`);
  },

  // Voters
  getVoterSegments: async (campaignId?: string): Promise<VoterSegment[]> => {
    const params = campaignId ? { campaignId } : {};
    const { data } = await client.get('/voters', { params });
    return data;
  },
  createVoterSegment: async (segment: Partial<VoterSegment>): Promise<VoterSegment> => {
    const { data } = await client.post('/voters', segment);
    return data;
  },
  updateVoterSegment: async (id: string, segment: Partial<VoterSegment>): Promise<VoterSegment> => {
    const { data } = await client.put(`/voters/${id}`, segment);
    return data;
  },
  deleteVoterSegment: async (id: string): Promise<void> => {
    await client.delete(`/voters/${id}`);
  },

  // Budget
  getBudgets: async (campaignId?: string): Promise<Budget[]> => {
    const params = campaignId ? { campaignId } : {};
    const { data } = await client.get('/budgets', { params });
    return data;
  },
  getBudgetSummary: async (campaignId: string): Promise<BudgetSummary> => {
    const { data } = await client.get(`/budgets/summary/${campaignId}`);
    return data;
  },
  createBudget: async (budget: Partial<Budget>): Promise<Budget> => {
    const { data } = await client.post('/budgets', budget);
    return data;
  },
  updateBudget: async (id: string, budget: Partial<Budget>): Promise<Budget> => {
    const { data } = await client.put(`/budgets/${id}`, budget);
    return data;
  },
  deleteBudget: async (id: string): Promise<void> => {
    await client.delete(`/budgets/${id}`);
  },

  // Volunteers
  getVolunteers: async (campaignId?: string): Promise<Volunteer[]> => {
    const params = campaignId ? { campaignId } : {};
    const { data } = await client.get('/volunteers', { params });
    return data;
  },
  createVolunteer: async (volunteer: Partial<Volunteer>): Promise<Volunteer> => {
    const { data } = await client.post('/volunteers', volunteer);
    return data;
  },
  updateVolunteer: async (id: string, volunteer: Partial<Volunteer>): Promise<Volunteer> => {
    const { data } = await client.put(`/volunteers/${id}`, volunteer);
    return data;
  },
  deleteVolunteer: async (id: string): Promise<void> => {
    await client.delete(`/volunteers/${id}`);
  },

  // Pledges
  getPledges: async (campaignId?: string): Promise<Pledge[]> => {
    const params = campaignId ? { campaignId } : {};
    const { data } = await client.get('/pledges', { params });
    return data;
  },
  createPledge: async (pledge: Partial<Pledge>): Promise<Pledge> => {
    const { data } = await client.post('/pledges', pledge);
    return data;
  },
  updatePledge: async (id: string, pledge: Partial<Pledge>): Promise<Pledge> => {
    const { data } = await client.put(`/pledges/${id}`, pledge);
    return data;
  },
  deletePledge: async (id: string): Promise<void> => {
    await client.delete(`/pledges/${id}`);
  },

  // Polls
  getPolls: async (campaignId?: string): Promise<PollResult[]> => {
    const params = campaignId ? { campaignId } : {};
    const { data } = await client.get('/polls', { params });
    return data;
  },
  getPollTrend: async (campaignId: string) => {
    const { data } = await client.get(`/polls/trend/${campaignId}`);
    return data;
  },
  createPoll: async (poll: Partial<PollResult>): Promise<PollResult> => {
    const { data } = await client.post('/polls', poll);
    return data;
  },
  updatePoll: async (id: string, poll: Partial<PollResult>): Promise<PollResult> => {
    const { data } = await client.put(`/polls/${id}`, poll);
    return data;
  },
  deletePoll: async (id: string): Promise<void> => {
    await client.delete(`/polls/${id}`);
  },

  // AI
  getAITypes: async (): Promise<AIType[]> => {
    const { data } = await client.get('/ai/types');
    return data;
  },
  chatWithAI: async (params: {
    campaignId?: string;
    type: string;
    message: string;
    context?: string;
  }): Promise<{ response: string; type: string }> => {
    const { data } = await client.post('/ai/chat', params);
    return data;
  },
  getAIHistory: async (campaignId?: string, type?: string): Promise<AIConversation[]> => {
    const params: Record<string, string> = {};
    if (campaignId) params.campaignId = campaignId;
    if (type) params.type = type;
    const { data } = await client.get('/ai/history', { params });
    return data;
  },
  getStrategyAdvice: async (campaignId: string, question: string) => {
    const { data } = await client.post('/ai/strategy', { campaignId, question });
    return data;
  },
  getPollAnalysis: async (campaignId: string, question: string) => {
    const { data } = await client.post('/ai/poll-analysis', { campaignId, question });
    return data;
  },
  getPledgeAdvice: async (campaignId: string, question: string, category?: string) => {
    const { data } = await client.post('/ai/pledge-advice', { campaignId, question, category });
    return data;
  },
  getSpeech: async (campaignId: string, topic: string, audience?: string, duration?: string) => {
    const { data } = await client.post('/ai/speech', { campaignId, topic, audience, duration });
    return data;
  },

  // ============================================
  // 선거 기획 (Strategies)
  // ============================================
  getStrategies: async (campaignId: string): Promise<Strategy[]> => {
    const { data } = await client.get(`/strategies/${campaignId}`);
    return data;
  },
  getStrategy: async (id: string): Promise<Strategy> => {
    const { data } = await client.get(`/strategies/detail/${id}`);
    return data;
  },
  createStrategy: async (strategy: Partial<Strategy>): Promise<Strategy> => {
    const { data } = await client.post('/strategies', strategy);
    return data;
  },
  updateStrategy: async (id: string, strategy: Partial<Strategy>): Promise<Strategy> => {
    const { data } = await client.put(`/strategies/${id}`, strategy);
    return data;
  },
  deleteStrategy: async (id: string): Promise<void> => {
    await client.delete(`/strategies/${id}`);
  },

  // Milestones
  getMilestones: async (campaignId: string): Promise<Milestone[]> => {
    const { data } = await client.get(`/strategies/milestones/${campaignId}`);
    return data;
  },
  createMilestone: async (milestone: Partial<Milestone>): Promise<Milestone> => {
    const { data } = await client.post('/strategies/milestones', milestone);
    return data;
  },
  updateMilestone: async (id: string, milestone: Partial<Milestone>): Promise<Milestone> => {
    const { data } = await client.put(`/strategies/milestones/${id}`, milestone);
    return data;
  },
  deleteMilestone: async (id: string): Promise<void> => {
    await client.delete(`/strategies/milestones/${id}`);
  },

  // ============================================
  // 조직 관리 (Organization)
  // ============================================
  getTeams: async (campaignId: string): Promise<Team[]> => {
    const { data } = await client.get(`/organization/teams/${campaignId}`);
    return data;
  },
  createTeam: async (team: Partial<Team>): Promise<Team> => {
    const { data } = await client.post('/organization/teams', team);
    return data;
  },
  updateTeam: async (id: string, team: Partial<Team>): Promise<Team> => {
    const { data } = await client.put(`/organization/teams/${id}`, team);
    return data;
  },
  deleteTeam: async (id: string): Promise<void> => {
    await client.delete(`/organization/teams/${id}`);
  },

  // Members
  getMembers: async (campaignId: string): Promise<OrganizationMember[]> => {
    const { data } = await client.get(`/organization/members/${campaignId}`);
    return data;
  },
  createMember: async (member: Partial<OrganizationMember>): Promise<OrganizationMember> => {
    const { data } = await client.post('/organization/members', member);
    return data;
  },
  updateMember: async (id: string, member: Partial<OrganizationMember>): Promise<OrganizationMember> => {
    const { data } = await client.put(`/organization/members/${id}`, member);
    return data;
  },
  deleteMember: async (id: string): Promise<void> => {
    await client.delete(`/organization/members/${id}`);
  },
  getOrganizationStats: async (campaignId: string): Promise<OrganizationStats> => {
    const { data } = await client.get(`/organization/stats/${campaignId}`);
    return data;
  },

  // ============================================
  // 콘텐츠 제작 (Contents)
  // ============================================
  getContents: async (campaignId: string, type?: string, status?: string): Promise<Content[]> => {
    const params: Record<string, string> = {};
    if (type) params.type = type;
    if (status) params.status = status;
    const { data } = await client.get(`/contents/${campaignId}`, { params });
    return data;
  },
  getContent: async (id: string): Promise<Content> => {
    const { data } = await client.get(`/contents/detail/${id}`);
    return data;
  },
  createContent: async (content: Partial<Content>): Promise<Content> => {
    const { data } = await client.post('/contents', content);
    return data;
  },
  updateContent: async (id: string, content: Partial<Content>): Promise<Content> => {
    const { data } = await client.put(`/contents/${id}`, content);
    return data;
  },
  deleteContent: async (id: string): Promise<void> => {
    await client.delete(`/contents/${id}`);
  },
  updateContentStatus: async (id: string, status: string): Promise<Content> => {
    const { data } = await client.patch(`/contents/${id}/status`, { status });
    return data;
  },
  getContentStats: async (campaignId: string): Promise<ContentStats> => {
    const { data } = await client.get(`/contents/stats/${campaignId}`);
    return data;
  },

  // Templates
  getTemplates: async (type?: string): Promise<ContentTemplate[]> => {
    const params: Record<string, string> = {};
    if (type) params.type = type;
    const { data } = await client.get('/contents/templates/list', { params });
    return data;
  },
  createTemplate: async (template: Partial<ContentTemplate>): Promise<ContentTemplate> => {
    const { data } = await client.post('/contents/templates', template);
    return data;
  },
  updateTemplate: async (id: string, template: Partial<ContentTemplate>): Promise<ContentTemplate> => {
    const { data } = await client.put(`/contents/templates/${id}`, template);
    return data;
  },
  deleteTemplate: async (id: string): Promise<void> => {
    await client.delete(`/contents/templates/${id}`);
  },

  // ============================================
  // 선거법 준수 검증 (Compliance)
  // ============================================
  getComplianceRules: async (category?: string): Promise<ComplianceRule[]> => {
    const params: Record<string, string> = {};
    if (category) params.category = category;
    const { data } = await client.get('/compliance/rules', { params });
    return data;
  },
  initComplianceRules: async (): Promise<{ message: string; rules?: ComplianceRule[] }> => {
    const { data } = await client.post('/compliance/rules/init');
    return data;
  },
  getComplianceStatus: async (campaignId: string): Promise<ComplianceStatus> => {
    const { data } = await client.get(`/compliance/status/${campaignId}`);
    return data;
  },
  getComplianceChecklists: async (campaignId: string, category?: string): Promise<ComplianceChecklist[]> => {
    const params: Record<string, string> = {};
    if (category) params.category = category;
    const { data } = await client.get(`/compliance/checklist/${campaignId}`, { params });
    return data;
  },
  initComplianceChecklist: async (campaignId: string): Promise<{ message: string; checklists?: ComplianceChecklist[] }> => {
    const { data } = await client.post(`/compliance/checklist/init/${campaignId}`);
    return data;
  },
  createComplianceChecklist: async (checklist: Partial<ComplianceChecklist>): Promise<ComplianceChecklist> => {
    const { data } = await client.post('/compliance/checklist', checklist);
    return data;
  },
  updateComplianceChecklist: async (id: string, checklist: Partial<ComplianceChecklist>): Promise<ComplianceChecklist> => {
    const { data } = await client.put(`/compliance/checklist/${id}`, checklist);
    return data;
  },
  toggleComplianceChecklist: async (id: string, completedBy?: string): Promise<ComplianceChecklist> => {
    const { data } = await client.patch(`/compliance/checklist/${id}/toggle`, { completedBy });
    return data;
  },
  deleteComplianceChecklist: async (id: string): Promise<void> => {
    await client.delete(`/compliance/checklist/${id}`);
  },
  getComplianceChecks: async (campaignId: string, status?: string): Promise<ComplianceCheck[]> => {
    const params: Record<string, string> = {};
    if (status) params.status = status;
    const { data } = await client.get(`/compliance/checks/${campaignId}`, { params });
    return data;
  },
  createComplianceCheck: async (check: Partial<ComplianceCheck>): Promise<ComplianceCheck> => {
    const { data } = await client.post('/compliance/check', check);
    return data;
  },
};

