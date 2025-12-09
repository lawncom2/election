import { useState, useRef, useEffect, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  Send,
  Sparkles,
  Target,
  BarChart3,
  FileText,
  Mic,
  Users,
  Lightbulb,
  RefreshCw,
  Copy,
  Check,
  Clock,
  MessageSquare,
  Zap,
  Download,
  Trash2,
  History,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import Card from '../components/Card';
import { PageLoading } from '../components/Loading';
import Empty from '../components/Empty';
import ExportDropdown from '../components/ExportDropdown';
import { api } from '../services/api';
import { useCampaign } from '../context/CampaignContext';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  type?: string;
  timestamp: Date;
}

const AI_TYPES = [
  {
    id: 'strategy',
    name: '선거 전략',
    icon: Target,
    color: 'from-blue-500 to-blue-700',
    description: '선거 전략 수립 및 캠페인 조언',
    prompts: [
      '현재 지지율을 높이기 위한 전략은?',
      '젊은 유권자층 공략 방법은?',
      '선거 막판 추진 전략은?',
    ],
  },
  {
    id: 'pollAnalysis',
    name: '여론 분석',
    icon: BarChart3,
    color: 'from-cyan-500 to-cyan-700',
    description: '여론조사 결과 분석 및 해석',
    prompts: [
      '최근 여론조사 결과를 분석해줘',
      '부동층 공략 전략은?',
      '지지율 변동 원인 분석',
    ],
  },
  {
    id: 'pledgeAdvisor',
    name: '공약 조언',
    icon: FileText,
    color: 'from-emerald-500 to-emerald-700',
    description: '공약 제안 및 개선 조언',
    prompts: [
      '청년 일자리 관련 공약 제안해줘',
      '환경 정책 공약 아이디어는?',
      '복지 정책 차별화 방안은?',
    ],
  },
  {
    id: 'speechWriter',
    name: '연설문',
    icon: Mic,
    color: 'from-purple-500 to-purple-700',
    description: '선거 연설문 작성 지원',
    prompts: [
      '출정식 연설문 작성해줘',
      '청년층 대상 연설문 작성해줘',
      '마지막 유세 연설문 작성해줘',
    ],
  },
  {
    id: 'opponentAnalysis',
    name: '경쟁 분석',
    icon: Users,
    color: 'from-red-500 to-red-700',
    description: '경쟁 후보 분석 및 대응 전략',
    prompts: [
      '경쟁 후보와의 차별화 전략은?',
      '상대 후보 약점 공략법은?',
      '정책 비교 분석을 해줘',
    ],
  },
  {
    id: 'voterAnalysis',
    name: '유권자 분석',
    icon: Lightbulb,
    color: 'from-amber-500 to-amber-700',
    description: '유권자 특성 분석 및 맞춤 전략',
    prompts: [
      '지역별 유권자 특성 분석해줘',
      '연령별 관심 이슈는 무엇인가?',
      '핵심 타겟층 공략법은?',
    ],
  },
];

export default function AIAssistant() {
  const { currentCampaign } = useCampaign();
  const [selectedType, setSelectedType] = useState(AI_TYPES[0]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { data: history = [], isLoading: historyLoading } = useQuery({
    queryKey: ['ai-history', currentCampaign?.id, selectedType.id],
    queryFn: () => api.getAIHistory(currentCampaign?.id, selectedType.id),
    enabled: !!currentCampaign,
  });

  const chatMutation = useMutation({
    mutationFn: (message: string) =>
      api.chatWithAI({
        campaignId: currentCampaign?.id,
        type: selectedType.id,
        message,
      }),
    onSuccess: (data) => {
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: data.response,
        type: data.type,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    },
    onError: () => {
      toast.error('AI 응답 생성에 실패했습니다. API 키를 확인해주세요.');
      // 에러 시 로딩 메시지 제거
      setMessages((prev) => prev.filter((m) => m.content !== '...'));
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // 타입 변경 시 메시지 초기화
    setMessages([]);
  }, [selectedType.id]);

  if (!currentCampaign) {
    return (
      <Empty
        title="캠페인을 선택해주세요"
        description="AI 어시스턴트를 사용하려면 먼저 캠페인을 선택해주세요."
      />
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || chatMutation.isPending) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    chatMutation.mutate(input.trim());
  };

  const handlePromptClick = (prompt: string) => {
    setInput(prompt);
    inputRef.current?.focus();
  };

  const copyToClipboard = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('클립보드에 복사되었습니다.');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearMessages = () => {
    setMessages([]);
  };

  const TypeIcon = selectedType.icon;

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-6">
      {/* 사이드바 - AI 타입 선택 */}
      <div className="w-80 space-y-4 overflow-y-auto">
        <Card className="sticky top-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-400" />
              AI 어시스턴트
            </h2>
            {messages.length > 0 && (
              <button
                onClick={() => {
                  const exportText = messages.map(m => 
                    `[${m.role === 'user' ? '사용자' : 'AI'}] ${format(m.timestamp, 'yyyy-MM-dd HH:mm')}\n${m.content}`
                  ).join('\n\n---\n\n');
                  const blob = new Blob([exportText], { type: 'text/plain;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `AI대화_${selectedType.name}_${format(new Date(), 'yyyyMMdd_HHmm')}.txt`;
                  link.click();
                  URL.revokeObjectURL(url);
                  toast.success('대화 내용이 저장되었습니다.');
                }}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                title="대화 내보내기"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
          </div>
          <p className="text-sm text-slate-400 mb-4">
            Gemini AI를 활용한 선거 캠페인 지원 서비스입니다.
          </p>
          <div className="space-y-2">
            {AI_TYPES.map((type) => {
              const Icon = type.icon;
              return (
                <button
                  key={type.id}
                  onClick={() => setSelectedType(type)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                    selectedType.id === type.id
                      ? `bg-gradient-to-r ${type.color} text-white`
                      : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700/50 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <div className="text-left">
                    <p className="font-medium">{type.name}</p>
                    <p className="text-xs opacity-80">{type.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* 추천 질문 */}
        <Card>
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            추천 질문
          </h3>
          <div className="space-y-2">
            {selectedType.prompts.map((prompt, index) => (
              <button
                key={index}
                onClick={() => handlePromptClick(prompt)}
                className="w-full text-left p-3 text-sm bg-slate-800/50 hover:bg-slate-700/50 rounded-lg text-slate-300 hover:text-white transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        </Card>

        {/* 이전 대화 기록 */}
        {history.length > 0 && (
          <Card>
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              최근 대화
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {history.slice(0, 5).map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => handlePromptClick(conv.userMessage)}
                  className="w-full text-left p-2 text-xs bg-slate-800/30 hover:bg-slate-700/50 rounded-lg text-slate-400 hover:text-white transition-colors"
                >
                  <p className="truncate">{conv.userMessage}</p>
                  <p className="text-slate-500 mt-1">
                    {conv.createdAt ? format(new Date(conv.createdAt), 'M/d HH:mm') : ''}
                  </p>
                </button>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* 메인 채팅 영역 */}
      <div className="flex-1 flex flex-col glass-card overflow-hidden">
        {/* 헤더 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl bg-gradient-to-br ${selectedType.color} flex items-center justify-center`}
            >
              <TypeIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-white">{selectedType.name}</h2>
              <p className="text-xs text-slate-400">{selectedType.description}</p>
            </div>
          </div>
          {messages.length > 0 && (
            <button
              onClick={clearMessages}
              className="flex items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              새 대화
            </button>
          )}
        </div>

        {/* 메시지 영역 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div
                className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${selectedType.color} flex items-center justify-center mb-6`}
              >
                <Bot className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                {selectedType.name} AI 어시스턴트
              </h3>
              <p className="text-slate-400 max-w-md mb-6">
                {currentCampaign.candidate} 후보의 캠페인에 대해 {selectedType.description}을
                도와드립니다. 아래 추천 질문을 클릭하거나 직접 질문을 입력해주세요.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {selectedType.prompts.map((prompt, index) => (
                  <button
                    key={index}
                    onClick={() => handlePromptClick(prompt)}
                    className="px-4 py-2 text-sm bg-slate-800 hover:bg-slate-700 rounded-full text-slate-300 hover:text-white transition-colors border border-slate-700"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <AnimatePresence>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] ${
                        message.role === 'user'
                          ? 'bg-blue-600 text-white rounded-2xl rounded-br-md'
                          : 'bg-slate-800 text-slate-200 rounded-2xl rounded-bl-md'
                      } px-5 py-4`}
                    >
                      {message.role === 'assistant' && message.content === '...' ? (
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" />
                          <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce delay-100" />
                          <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce delay-200" />
                        </div>
                      ) : message.role === 'assistant' ? (
                        <div className="prose prose-invert prose-sm max-w-none">
                          <ReactMarkdown
                            components={{
                              h1: ({ children }) => (
                                <h1 className="text-lg font-bold text-white mb-2">{children}</h1>
                              ),
                              h2: ({ children }) => (
                                <h2 className="text-base font-semibold text-white mb-2">{children}</h2>
                              ),
                              h3: ({ children }) => (
                                <h3 className="text-sm font-semibold text-white mb-1">{children}</h3>
                              ),
                              p: ({ children }) => (
                                <p className="mb-3 last:mb-0 leading-relaxed">{children}</p>
                              ),
                              ul: ({ children }) => (
                                <ul className="list-disc pl-5 mb-3 space-y-1">{children}</ul>
                              ),
                              ol: ({ children }) => (
                                <ol className="list-decimal pl-5 mb-3 space-y-1">{children}</ol>
                              ),
                              li: ({ children }) => <li className="text-slate-300">{children}</li>,
                              strong: ({ children }) => (
                                <strong className="font-semibold text-white">{children}</strong>
                              ),
                              blockquote: ({ children }) => (
                                <blockquote className="border-l-4 border-blue-500 pl-4 italic text-slate-400">
                                  {children}
                                </blockquote>
                              ),
                            }}
                          >
                            {message.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      )}

                      {message.role === 'assistant' && message.content !== '...' && (
                        <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-slate-700">
                          <button
                            onClick={() => copyToClipboard(message.content, message.id)}
                            className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors"
                          >
                            {copiedId === message.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                복사됨
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                복사
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {chatMutation.isPending && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="bg-slate-800 text-slate-200 rounded-2xl rounded-bl-md px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"
                        style={{ animationDelay: '0ms' }}
                      />
                      <div
                        className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"
                        style={{ animationDelay: '150ms' }}
                      />
                      <div
                        className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"
                        style={{ animationDelay: '300ms' }}
                      />
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* 입력 영역 */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-700">
          <div className="flex items-end gap-3">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                placeholder={`${selectedType.name}에 대해 질문하세요...`}
                className="input-field pr-12 min-h-[56px] max-h-40 resize-none"
                rows={1}
                disabled={chatMutation.isPending}
              />
              <div className="absolute right-3 bottom-3 text-xs text-slate-500">
                Shift+Enter: 줄바꿈
              </div>
            </div>
            <button
              type="submit"
              disabled={!input.trim() || chatMutation.isPending}
              className={`p-4 rounded-xl transition-all ${
                input.trim() && !chatMutation.isPending
                  ? `bg-gradient-to-r ${selectedType.color} text-white shadow-lg hover:shadow-xl`
                  : 'bg-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              {chatMutation.isPending ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2 text-center">
            AI 응답은 참고용이며, 실제 선거 전략 수립 시 전문가의 검토를 권장합니다.
          </p>
        </form>
      </div>
    </div>
  );
}
