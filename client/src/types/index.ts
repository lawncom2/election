export interface Campaign {
  id: string;
  name: string;
  candidate: string;
  party: string | null;
  region: string;
  electionType: string;
  electionDate: string;
  slogan: string | null;
  description: string | null;
  status: 'preparing' | 'active' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export interface Schedule {
  id: string;
  campaignId: string;
  title: string;
  description: string | null;
  location: string | null;
  startTime: string;
  endTime: string | null;
  type: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  createdAt: string;
  updatedAt: string;
  campaign?: { name: string };
}

export interface VoterSegment {
  id: string;
  campaignId: string;
  name: string;
  region: string;
  ageGroup: string | null;
  gender: string | null;
  population: number;
  supportRate: number | null;
  keyIssues: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  campaign?: { name: string };
}

export interface Budget {
  id: string;
  campaignId: string;
  category: string;
  item: string;
  planned: number;
  spent: number;
  description: string | null;
  date: string | null;
  createdAt: string;
  updatedAt: string;
  campaign?: { name: string };
}

export interface Volunteer {
  id: string;
  campaignId: string;
  name: string;
  phone: string | null;
  email: string | null;
  region: string | null;
  skills: string | null;
  availability: string | null;
  status: 'active' | 'inactive';
  joinedAt: string;
  notes: string | null;
  activities?: VolunteerActivity[];
  campaign?: { name: string };
}

export interface VolunteerActivity {
  id: string;
  volunteerId: string;
  activity: string;
  date: string;
  hours: number;
  location: string | null;
  notes: string | null;
  createdAt: string;
}

export interface Pledge {
  id: string;
  campaignId: string;
  title: string;
  category: string;
  summary: string;
  details: string | null;
  targetGroup: string | null;
  priority: number;
  status: 'draft' | 'published';
  createdAt: string;
  updatedAt: string;
  campaign?: { name: string };
}

export interface PollResult {
  id: string;
  campaignId: string;
  pollDate: string;
  source: string;
  supportRate: number;
  competitor1Name: string | null;
  competitor1Rate: number | null;
  competitor2Name: string | null;
  competitor2Rate: number | null;
  undecided: number | null;
  sampleSize: number | null;
  marginError: number | null;
  notes: string | null;
  createdAt: string;
  campaign?: { name: string };
}

export interface AIConversation {
  id: string;
  campaignId: string | null;
  type: string;
  userMessage: string;
  aiResponse: string;
  createdAt: string;
  campaign?: { name: string };
}

export interface DashboardData {
  campaign: Campaign & { dDay: number };
  poll: {
    latest: PollResult | null;
    trend: Array<{
      date: string;
      supportRate: number;
      competitor1: number | null;
      competitor2: number | null;
    }>;
    change: number;
  };
  schedule: {
    upcoming: Schedule[];
    stats: Record<string, number>;
  };
  budget: {
    totalPlanned: number;
    totalSpent: number;
    remaining: number;
    utilizationRate: number;
    byCategory: Array<{
      category: string;
      planned: number;
      spent: number;
      utilizationRate: number;
    }>;
  };
  voters: {
    total: number;
    avgSupportRate: number | null;
    byRegion: Array<{
      region: string;
      population: number;
      supportRate: number | null;
    }>;
    byAge: Array<{
      ageGroup: string;
      population: number;
      supportRate: number | null;
    }>;
  };
  volunteers: {
    total: number;
    active: number;
  };
  pledges: {
    total: number;
    published: number;
    byCategory: Array<{
      category: string;
      count: number;
    }>;
  };
}

export interface BudgetSummary {
  totalPlanned: number;
  totalSpent: number;
  remaining: number;
  utilizationRate: number;
  byCategory: Array<{
    category: string;
    planned: number;
    spent: number;
    remaining: number;
    utilizationRate: number;
  }>;
}

export interface AIType {
  id: string;
  name: string;
  description: string;
}

// ============================================
// 선거 기획 및 조직 관리 타입
// ============================================

export interface Strategy {
  id: string;
  campaignId: string;
  title: string;
  category: 'vision' | 'positioning' | 'messaging' | 'targeting' | 'tactics';
  content: string;
  priority: number;
  status: 'draft' | 'review' | 'approved';
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  campaignId: string;
  title: string;
  description: string | null;
  dueDate: string;
  status: 'pending' | 'in_progress' | 'completed' | 'delayed';
  progress: number;
  category: 'preparation' | 'campaign' | 'election' | 'post';
  assignedTo: string | null;
  priority: 'low' | 'medium' | 'high' | 'critical';
  createdAt: string;
  updatedAt: string;
}

export interface Team {
  id: string;
  campaignId: string;
  name: string;
  description: string | null;
  color: string | null;
  leaderId: string | null;
  members?: OrganizationMember[];
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  id: string;
  campaignId: string;
  teamId: string | null;
  team?: Team;
  name: string;
  role: string;
  title: string | null;
  phone: string | null;
  email: string | null;
  department: string | null;
  responsibilities: string | null;
  photo: string | null;
  isLeader: boolean;
  status: 'active' | 'inactive';
  joinedAt: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Content {
  id: string;
  campaignId: string;
  title: string;
  type: 'speech' | 'press_release' | 'social_media' | 'poster' | 'leaflet' | 'video_script';
  category: string | null;
  content: string;
  targetAudience: string | null;
  channel: string | null;
  scheduledAt: string | null;
  publishedAt: string | null;
  status: 'draft' | 'review' | 'approved' | 'published';
  tags: string | null;
  attachments: string | null;
  performance: string | null;
  createdBy: string | null;
  approvedBy: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContentTemplate {
  id: string;
  name: string;
  type: string;
  description: string | null;
  template: string;
  variables: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationStats {
  totalMembers: number;
  activeMembers: number;
  teams: number;
  leaders: number;
  byDepartment: Array<{ department: string; count: number }>;
  byRole: Array<{ role: string; count: number }>;
}

export interface ContentStats {
  total: number;
  published: number;
  drafts: number;
  review: number;
  byType: Array<{ type: string; count: number }>;
}

// ============================================
// 선거법 준수 검증 타입
// ============================================

export interface ComplianceRule {
  id: string;
  code: string;
  name: string;
  category: 'budget' | 'period' | 'activity' | 'donation' | 'publicity' | 'election_day';
  description: string;
  lawReference: string | null;
  electionType: string | null;
  threshold: number | null;
  unit: string | null;
  severity: 'info' | 'warning' | 'critical';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceCheck {
  id: string;
  campaignId: string;
  ruleId: string;
  rule: ComplianceRule;
  status: 'pending' | 'pass' | 'warning' | 'violation';
  currentValue: number | null;
  threshold: number | null;
  percentage: number | null;
  details: string | null;
  checkedAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceChecklist {
  id: string;
  campaignId: string;
  category: 'registration' | 'finance' | 'campaign' | 'publicity' | 'election_day';
  item: string;
  description: string | null;
  lawReference: string | null;
  dueDate: string | null;
  isCompleted: boolean;
  completedAt: string | null;
  completedBy: string | null;
  evidence: string | null;
  notes: string | null;
  priority: 'low' | 'medium' | 'high' | 'critical';
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceStatus {
  campaign: {
    id: string;
    name: string;
    electionType: string;
    electionDate: string;
    daysToElection: number;
    isCampaignPeriod: boolean;
  };
  budget: {
    totalPlanned: number;
    totalSpent: number;
    budgetLimit: number | null;
    percentage: number | null;
  };
  violations: Array<{
    rule: ComplianceRule;
    currentValue?: number;
    threshold?: number;
    percentage?: number;
    message: string;
  }>;
  warnings: Array<{
    rule: ComplianceRule;
    currentValue?: number;
    threshold?: number;
    percentage?: number;
    message: string;
  }>;
  recentChecks: ComplianceCheck[];
  checklists: ComplianceChecklist[];
  checklistStats: {
    total: number;
    completed: number;
    pending: number;
    byCategory: Record<string, { total: number; completed: number }>;
  };
  rules: number;
}

