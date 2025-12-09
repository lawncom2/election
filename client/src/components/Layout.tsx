import { Outlet, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Wallet,
  UserCheck,
  FileText,
  BarChart3,
  Bot,
  Vote,
  ChevronDown,
  Target,
  Building,
  PenTool,
  Scale,
} from 'lucide-react';
import { useCampaign } from '../context/CampaignContext';
import { useState } from 'react';

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: '대시보드' },
  { path: '/schedules', icon: Calendar, label: '일정 관리' },
  { path: '/strategy', icon: Target, label: '선거 기획' },
  { path: '/organization', icon: Building, label: '조직 관리' },
  { path: '/voters', icon: Users, label: '유권자 분석' },
  { path: '/budget', icon: Wallet, label: '예산 관리' },
  { path: '/volunteers', icon: UserCheck, label: '자원봉사자' },
  { path: '/pledges', icon: FileText, label: '공약 관리' },
  { path: '/polls', icon: BarChart3, label: '여론조사' },
  { path: '/contents', icon: PenTool, label: '콘텐츠 제작' },
  { path: '/compliance', icon: Scale, label: '선거법 준수' },
  { path: '/ai', icon: Bot, label: 'AI 어시스턴트' },
];

export default function Layout() {
  const { campaigns, currentCampaign, setCurrentCampaign, isLoading } = useCampaign();
  const [showCampaignDropdown, setShowCampaignDropdown] = useState(false);

  return (
    <div className="flex min-h-screen">
      {/* 사이드바 */}
      <aside className="w-72 bg-slate-900/80 backdrop-blur-xl border-r border-slate-700/50 fixed h-full z-30">
        <div className="flex flex-col h-full">
          {/* 로고 */}
          <div className="p-6 border-b border-slate-700/50">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-500/30">
                <Vote className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">선거 관리</h1>
                <p className="text-xs text-slate-400">2026 지방선거</p>
              </div>
            </div>
          </div>

          {/* 캠페인 선택 */}
          <div className="p-4 border-b border-slate-700/50">
            <div className="relative">
              <button
                onClick={() => setShowCampaignDropdown(!showCampaignDropdown)}
                className="w-full flex items-center justify-between px-4 py-3 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-blue-500/50 transition-colors"
              >
                <div className="text-left">
                  <p className="text-xs text-slate-400">현재 캠페인</p>
                  <p className="text-sm font-medium text-white truncate">
                    {isLoading ? '로딩 중...' : currentCampaign?.name || '캠페인 선택'}
                  </p>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showCampaignDropdown ? 'rotate-180' : ''}`} />
              </button>

              {showCampaignDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute top-full left-0 right-0 mt-2 bg-slate-800 rounded-xl border border-slate-700 shadow-xl overflow-hidden z-50"
                >
                  {campaigns.map((campaign) => (
                    <button
                      key={campaign.id}
                      onClick={() => {
                        setCurrentCampaign(campaign);
                        setShowCampaignDropdown(false);
                      }}
                      className={`w-full px-4 py-3 text-left hover:bg-slate-700/50 transition-colors ${
                        currentCampaign?.id === campaign.id ? 'bg-blue-500/10 border-l-2 border-blue-500' : ''
                      }`}
                    >
                      <p className="text-sm font-medium text-white">{campaign.name}</p>
                      <p className="text-xs text-slate-400">{campaign.region}</p>
                    </button>
                  ))}
                  <NavLink
                    to="/campaigns"
                    onClick={() => setShowCampaignDropdown(false)}
                    className="block w-full px-4 py-3 text-center text-sm text-blue-400 hover:bg-slate-700/50 border-t border-slate-700"
                  >
                    + 새 캠페인 만들기
                  </NavLink>
                </motion.div>
              )}
            </div>
          </div>

          {/* 네비게이션 */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `nav-item ${isActive ? 'active' : ''}`
                }
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          {/* 푸터 */}
          <div className="p-4 border-t border-slate-700/50">
            <div className="text-center">
              <p className="text-xs text-slate-500">Powered by Gemini AI</p>
              <p className="text-xs text-slate-600 mt-1">v1.0.0</p>
            </div>
          </div>
        </div>
      </aside>

      {/* 메인 컨텐츠 */}
      <main className="flex-1 ml-72">
        <div className="min-h-screen p-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Outlet />
          </motion.div>
        </div>
      </main>
    </div>
  );
}

