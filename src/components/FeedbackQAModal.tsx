import React, { useState, useMemo } from 'react';
import { 
  X, 
  HelpCircle, 
  MessageSquarePlus, 
  CheckCircle2, 
  Clock, 
  Pin, 
  Send, 
  Search, 
  Filter, 
  Sparkles, 
  ShieldCheck, 
  Car, 
  Store, 
  AlertCircle, 
  Trash2,
  ChevronDown,
  Megaphone,
  Check
} from 'lucide-react';
import { PolicyFeedback, UserAccount, BenefitPolicy } from '../types';
import { VEHICLE_MODELS } from '../data/mockData';

interface FeedbackQAModalProps {
  currentUser: UserAccount;
  feedbacks: PolicyFeedback[];
  policies: BenefitPolicy[];
  initialPolicyId?: string;
  onClose: () => void;
  onSubmitFeedback: (payload: {
    policyId?: string;
    policyTitle?: string;
    vehicleModel?: string;
    question: string;
    category: PolicyFeedback['category'];
    submitterTag: string;
  }) => Promise<void>;
  onAnswerFeedback: (feedbackId: string, answer: string) => Promise<void>;
  onTogglePin?: (feedbackId: string) => Promise<void>;
  onDeleteFeedback?: (feedbackId: string) => Promise<void>;
}

export const FeedbackQAModal: React.FC<FeedbackQAModalProps> = ({
  currentUser,
  feedbacks,
  policies,
  initialPolicyId,
  onClose,
  onSubmitFeedback,
  onAnswerFeedback,
  onTogglePin,
  onDeleteFeedback,
}) => {
  // Tab / Filter states
  const [activeTab, setActiveTab] = useState<'ALL' | 'ANSWERED' | 'PENDING' | 'PINNED'>('ALL');
  const [selectedModel, setSelectedModel] = useState<string>('全部车型');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Show new question submission form
  const [showSubmitForm, setShowSubmitForm] = useState<boolean>(!!initialPolicyId);

  // New question form state
  const [selectedPolicyId, setSelectedPolicyId] = useState<string>(initialPolicyId || '');
  const [questionModel, setQuestionModel] = useState<string>('全部车型');
  const [category, setCategory] = useState<PolicyFeedback['category']>('POLICY_DOUBT');
  const [submitterTag, setSubmitterTag] = useState<string>('');
  const [questionText, setQuestionText] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Admin answering state
  const [answeringFeedbackId, setAnsweringFeedbackId] = useState<string | null>(null);
  const [officialAnswerText, setOfficialAnswerText] = useState<string>('');
  const [isAnswering, setIsAnswering] = useState<boolean>(false);

  // Admin action state (delete confirm & action loading)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Filtered feedback list
  const filteredFeedbacks = useMemo(() => {
    return feedbacks.filter((item) => {
      // 1. Tab filter
      if (activeTab === 'ANSWERED' && item.status !== 'ANSWERED') return false;
      if (activeTab === 'PENDING' && item.status !== 'PENDING') return false;
      if (activeTab === 'PINNED' && !item.isPinned) return false;

      // 2. Vehicle Model filter
      if (selectedModel !== '全部车型') {
        if (item.vehicleModel && item.vehicleModel !== '全部车型' && item.vehicleModel !== selectedModel) {
          return false;
        }
      }

      // 3. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchQ = item.question.toLowerCase().includes(q);
        const matchA = (item.officialAnswer || '').toLowerCase().includes(q);
        const matchTag = (item.submitterTag || '').toLowerCase().includes(q);
        const matchPolicy = (item.policyTitle || '').toLowerCase().includes(q);
        if (!matchQ && !matchA && !matchTag && !matchPolicy) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      // Pinned items on top
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [feedbacks, activeTab, selectedModel, searchQuery]);

  // Handle new question submit
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;

    setIsSubmitting(true);
    try {
      const targetPolicy = policies.find(p => p.id === selectedPolicyId);
      await onSubmitFeedback({
        policyId: selectedPolicyId || undefined,
        policyTitle: targetPolicy?.title || undefined,
        vehicleModel: questionModel,
        question: questionText.trim(),
        category,
        submitterTag: submitterTag.trim() || (currentUser.role === 'STORE' ? '一线门店反馈' : '中台管理组'),
      });
      setQuestionText('');
      setShowSubmitForm(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Admin answer submit
  const handleAnswerSubmit = async (feedbackId: string) => {
    if (!officialAnswerText.trim()) return;

    setIsAnswering(true);
    try {
      await onAnswerFeedback(feedbackId, officialAnswerText.trim());
      setAnsweringFeedbackId(null);
      setOfficialAnswerText('');
    } finally {
      setIsAnswering(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#12141A] border border-white/10 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-white/10 bg-[#0F1116] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <MessageSquarePlus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">销售政策答疑与问题反馈中心</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 font-semibold">
                  全省公开统一答疑
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                {currentUser.role === 'ADMIN' 
                  ? '中台宣发管理端：可对门店提出的政策疑问进行公开官方答复，并置顶重点 FAQ' 
                  : '一线门店端：遇到政策执行疑难、客户特殊情况一键反馈，查阅中台官方答复'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!showSubmitForm && (
              <button
                type="button"
                onClick={() => setShowSubmitForm(true)}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>我要提问/反馈</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Submit Question Box (Collapsible) */}
        {showSubmitForm && (
          <div className="p-5 bg-[#0A0C10] border-b border-white/10 animate-fadeIn">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                填写问题与执行反馈（提交后中台将公开答复）
              </span>
              <button
                type="button"
                onClick={() => setShowSubmitForm(false)}
                className="text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                收起
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                
                {/* Related Policy (Optional) */}
                <div>
                  <label className="text-zinc-400 block mb-1">关联政策 (可选)</label>
                  <select
                    value={selectedPolicyId}
                    onChange={(e) => setSelectedPolicyId(e.target.value)}
                    className="w-full bg-[#16181F] border border-white/10 rounded-lg p-2 text-zinc-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="">通用政策 / 不指定</option>
                    {policies.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.title.length > 25 ? p.title.slice(0, 25) + '...' : p.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Related Vehicle Model */}
                <div>
                  <label className="text-zinc-400 block mb-1">适用车型</label>
                  <select
                    value={questionModel}
                    onChange={(e) => setQuestionModel(e.target.value)}
                    className="w-full bg-[#16181F] border border-white/10 rounded-lg p-2 text-zinc-200 focus:outline-none focus:border-blue-500"
                  >
                    {VEHICLE_MODELS.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                {/* Feedback Category */}
                <div>
                  <label className="text-zinc-400 block mb-1">问题分类</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full bg-[#16181F] border border-white/10 rounded-lg p-2 text-zinc-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="POLICY_DOUBT">政策口径疑问 (选装/贴息/金额)</option>
                    <option value="SPECIAL_CASE">客户特殊个案 (亲属置换/省外过户)</option>
                    <option value="SALES_DISPUTE">核销与订单流程</option>
                    <option value="OTHER">其他建议与反馈</option>
                  </select>
                </div>

              </div>

              {/* Submitter Tag */}
              <div>
                <label className="text-zinc-400 block mb-1">门店/提问人备注 (如: 石家庄万达店 / 销售顾问)</label>
                <input
                  type="text"
                  value={submitterTag}
                  onChange={(e) => setSubmitterTag(e.target.value)}
                  placeholder="例如：石家庄万象城店 / 交付运营"
                  className="w-full bg-[#16181F] border border-white/10 rounded-lg p-2 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Question Text */}
              <div>
                <label className="text-zinc-400 block mb-1">具体问题与反馈描述 <span className="text-rose-400">*</span></label>
                <textarea
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="请详细描述一线销售遇到的具体问题、客户疑义或核销执行中的疑问..."
                  rows={3}
                  className="w-full bg-[#16181F] border border-white/10 rounded-lg p-2.5 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowSubmitForm(false)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !questionText.trim()}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-semibold flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? '提交中...' : '提交问题反馈'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filter Toolbar */}
        <div className="p-4 border-b border-white/10 bg-[#0E1015] flex flex-col sm:flex-row items-center justify-between gap-3">
          
          {/* Tabs */}
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/5 text-xs w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                activeTab === 'ALL' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              全部问答 ({feedbacks.length})
            </button>
            <button
              onClick={() => setActiveTab('PINNED')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1 cursor-pointer ${
                activeTab === 'PINNED' ? 'bg-amber-500 text-black font-bold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Pin className="w-3 h-3" />
              精选FAQ ({feedbacks.filter(f => f.isPinned).length})
            </button>
            <button
              onClick={() => setActiveTab('ANSWERED')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1 cursor-pointer ${
                activeTab === 'ANSWERED' ? 'bg-emerald-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              已解答 ({feedbacks.filter(f => f.status === 'ANSWERED').length})
            </button>
            <button
              onClick={() => setActiveTab('PENDING')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1 cursor-pointer ${
                activeTab === 'PENDING' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Clock className="w-3 h-3" />
              待答复 ({feedbacks.filter(f => f.status === 'PENDING').length})
            </button>
          </div>

          {/* Search & Model Filter */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="text-xs bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-zinc-300 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {VEHICLE_MODELS.map(m => (
                <option key={m} value={m} className="bg-[#16181D]">{m}</option>
              ))}
            </select>

            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索问题或答复..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white/5 border border-white/10 rounded-lg text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

        </div>

        {/* Feedback List */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {filteredFeedbacks.length === 0 ? (
            <div className="py-12 text-center text-zinc-500 space-y-3">
              <HelpCircle className="w-12 h-12 mx-auto text-zinc-600" />
              <p className="text-sm">暂无匹配的问题反馈记录</p>
              <button
                type="button"
                onClick={() => setShowSubmitForm(true)}
                className="text-xs text-blue-400 hover:underline cursor-pointer"
              >
                点此提交第一条一线反馈
              </button>
            </div>
          ) : (
            filteredFeedbacks.map((fb) => {
              const isAnsweringCurrent = answeringFeedbackId === fb.id;

              return (
                <div
                  key={fb.id}
                  className={`p-4 rounded-xl border transition-all space-y-3 ${
                    fb.isPinned
                      ? 'bg-amber-500/5 border-amber-500/30 ring-1 ring-amber-500/20'
                      : fb.status === 'ANSWERED'
                      ? 'bg-[#16181F] border-white/5'
                      : 'bg-[#1A1816] border-amber-500/20'
                  }`}
                >
                  
                  {/* Top Meta Line */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 flex-wrap">
                      
                      {/* Pinned Tag */}
                      {fb.isPinned && (
                        <span className="px-2 py-0.5 rounded bg-amber-500 text-black font-bold text-[10px] flex items-center gap-1">
                          <Pin className="w-3 h-3" />
                          置顶FAQ
                        </span>
                      )}

                      {/* Status Tag */}
                      {fb.status === 'ANSWERED' ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-medium text-[10px] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          已官方答复
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 font-medium text-[10px] flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          等待中台答复
                        </span>
                      )}

                      {/* Model & Policy tags */}
                      {fb.vehicleModel && fb.vehicleModel !== '全部车型' && (
                        <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px]">
                          {fb.vehicleModel}
                        </span>
                      )}

                      {fb.policyTitle && (
                        <span className="px-2 py-0.5 rounded bg-white/5 text-zinc-300 border border-white/5 text-[10px] truncate max-w-xs">
                          关联: {fb.policyTitle}
                        </span>
                      )}

                      {currentUser.role === 'ADMIN' ? (
                        <span className="text-zinc-500 text-[11px]">
                          来自: <strong className="text-zinc-400">{fb.submitterTag || fb.submitterName}</strong> · {fb.createdAt}
                        </span>
                      ) : (
                        <span className="text-zinc-500 text-[11px]">中台已公开答疑</span>
                      )}
                    </div>

                    {/* Admin Action buttons */}
                    {currentUser.role === 'ADMIN' && (
                      <div className="flex items-center gap-1.5">
                        {onTogglePin && (
                          <button
                            type="button"
                            disabled={actionLoadingId === fb.id}
                            onClick={async () => {
                              setActionLoadingId(fb.id);
                              try {
                                await onTogglePin(fb.id);
                              } finally {
                                setActionLoadingId(null);
                              }
                            }}
                            className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 border ${
                              fb.isPinned
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                                : 'bg-white/5 text-zinc-400 border-white/10 hover:text-white hover:bg-white/10 hover:border-white/20'
                            } ${actionLoadingId === fb.id ? 'opacity-50 pointer-events-none' : ''}`}
                            title={fb.isPinned ? '取消置顶' : '置顶为精选FAQ'}
                          >
                            <Pin className={`w-3.5 h-3.5 ${fb.isPinned ? 'text-amber-400 fill-amber-400' : ''}`} />
                            <span className="text-[11px]">{fb.isPinned ? '已置顶' : '置顶'}</span>
                          </button>
                        )}

                        {onDeleteFeedback && (
                          deleteConfirmId === fb.id ? (
                            <div className="flex items-center gap-1.5 bg-rose-950/80 border border-rose-500/40 rounded-lg px-2 py-0.5 animate-fadeIn">
                              <span className="text-[11px] text-rose-300 font-medium">撤回公开答疑?</span>
                              <button
                                type="button"
                                disabled={actionLoadingId === fb.id}
                                onClick={async () => {
                                  setActionLoadingId(fb.id);
                                  try {
                                    await onDeleteFeedback(fb.id);
                                    setDeleteConfirmId(null);
                                  } finally {
                                    setActionLoadingId(null);
                                  }
                                }}
                                className="px-1.5 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold transition-colors cursor-pointer"
                              >
                                {actionLoadingId === fb.id ? '撤回中...' : '确定'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(null)}
                                className="text-[10px] text-zinc-400 hover:text-zinc-200 px-1 py-0.5 cursor-pointer"
                              >
                                取消
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(fb.id)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 border border-white/5 hover:border-rose-500/30 transition-colors cursor-pointer"
                              title="撤回公开答疑（保留原始问题）"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  {/* Question Content */}
                  <div className="text-sm font-medium text-white pl-1 flex items-start gap-2">
                    <span className="text-blue-400 font-bold font-mono">Q:</span>
                    <span className="leading-relaxed">{currentUser.role === 'ADMIN' ? fb.question : (fb.publicQuestion || fb.question)}</span>
                  </div>

                  {/* Official Answer Section */}
                  {fb.officialAnswer ? (
                    <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-zinc-200 space-y-1.5">
                      <div className="flex items-center justify-between text-emerald-400 font-bold text-[11px]">
                        <span className="flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4" />
                          中台官方答疑口径 ({fb.answeredBy || '中台宣发管理组'})
                        </span>
                        <span className="text-zinc-500 font-normal">{fb.answeredAt}</span>
                      </div>
                      <p className="leading-relaxed text-zinc-100 font-normal pl-5">
                        {fb.officialAnswer}
                      </p>
                      {currentUser.role === 'ADMIN' && !isAnsweringCurrent && (
                        <button
                          type="button"
                          onClick={() => {
                            setAnsweringFeedbackId(fb.id);
                            setOfficialAnswerText(fb.officialAnswer || '');
                          }}
                          className="ml-5 text-[11px] text-amber-300 hover:text-amber-200 underline underline-offset-2"
                        >
                          编辑公开答复
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-500 pl-6 flex items-center justify-between">
                      <span>中台管理组正在核对政策口径，答复后将在此公开发布...</span>
                      {currentUser.role === 'ADMIN' && !isAnsweringCurrent && (
                        <button
                          type="button"
                          onClick={() => {
                            setAnsweringFeedbackId(fb.id);
                            setOfficialAnswerText('');
                          }}
                          className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg text-xs flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
                        >
                          <Megaphone className="w-3 h-3" />
                          官方公开答复
                        </button>
                      )}
                    </div>
                  )}

                  {/* Admin Editing / Answering Box */}
                  {currentUser.role === 'ADMIN' && isAnsweringCurrent && (
                    <div className="p-3.5 rounded-xl bg-[#0F1116] border border-amber-500/30 space-y-2.5 animate-fadeIn">
                      <div className="flex items-center justify-between text-xs font-bold text-amber-400">
                        <span className="flex items-center gap-1">
                          <Megaphone className="w-3.5 h-3.5" />
                          发布中台官方答复（全省门店可见）
                        </span>
                        <button
                          type="button"
                          onClick={() => setAnsweringFeedbackId(null)}
                          className="text-zinc-500 hover:text-white"
                        >
                          取消
                        </button>
                      </div>

                      <textarea
                        value={officialAnswerText}
                        onChange={(e) => setOfficialAnswerText(e.target.value)}
                        placeholder="请输入官方权威答复、执行标准与注意事项..."
                        rows={3}
                        className="w-full bg-[#16181F] border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500"
                        autoFocus
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setAnsweringFeedbackId(null)}
                          className="px-3 py-1 rounded bg-white/5 text-zinc-400 text-xs hover:text-white cursor-pointer"
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAnswerSubmit(fb.id)}
                          disabled={isAnswering || !officialAnswerText.trim()}
                          className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1 shadow-md transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isAnswering ? '发布中...' : '正式发布答复'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-[#0F1116] flex items-center justify-between text-xs text-zinc-500">
          <span>共收录 {feedbacks.length} 条政策执行问答与反馈</span>
          <div className="flex items-center gap-3">
            <span className="text-zinc-400">当前身份: {currentUser.roleTitle}</span>
            <button
              onClick={onClose}
              className="px-3 py-1 bg-white/10 hover:bg-white/15 text-white rounded-lg transition-colors cursor-pointer"
            >
              关闭
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
