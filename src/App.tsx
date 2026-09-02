import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Search, 
  Sparkles, 
  Lock, 
  Car, 
  Calendar, 
  AlertTriangle, 
  ShieldCheck, 
  Eye, 
  Plus, 
  CheckCircle2, 
  Clock, 
  RefreshCw, 
  X, 
  MessageSquarePlus,
  HelpCircle,
  Megaphone,
  Store,
  Layers,
  ChevronRight,
  Database,
  Trash2,
  Share2
} from 'lucide-react';
import { 
  BenefitPolicy, 
  UserAccount, 
  UserRole, 
  BenefitCategory, 
  BenefitOrderType,
  BENEFIT_ORDER_TYPE_OPTIONS,
  PolicyFeedback 
} from './types';
import { 
  UNIVERSAL_USERS, 
  VEHICLE_MODELS,
  HIMA_VEHICLE_SERIES
} from './data/mockData';
import { canUserViewPolicy, getPolicyStatusInfo } from './utils/helpers';
import { Header } from './components/Header';
import { LoginScreen } from './components/LoginScreen';
import { PolicyCard } from './components/PolicyCard';
import { PolicyDetailModal } from './components/PolicyDetailModal';
import { PolicyUploadOCRModal } from './components/PolicyUploadOCRModal';
import { FeedbackQAModal } from './components/FeedbackQAModal';
import { EmergencyTakedownModal } from './components/EmergencyTakedownModal';
import { TalkTrackModal } from './components/TalkTrackModal';
import { TraceAuditModal } from './components/TraceAuditModal';

const AUTH_STORAGE_KEY = 'hima_hebei_auth_user_v2';
const TOKEN_STORAGE_KEY = 'hima_auth_token_v2';

export default function App() {
  // Authentication State
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Failed to parse stored auth user');
    }
    return null; // Show login on initial load
  });

  const [allUsers, setAllUsers] = useState<UserAccount[]>(UNIVERSAL_USERS);
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch (e) {
      return null;
    }
  });

  // Backend Synchronized Data
  const [policies, setPolicies] = useState<BenefitPolicy[]>([]);
  const [feedbacks, setFeedbacks] = useState<PolicyFeedback[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);

  // Modals and Active View
  const [selectedDetailPolicy, setSelectedDetailPolicy] = useState<BenefitPolicy | null>(null);
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [policyToEdit, setPolicyToEdit] = useState<BenefitPolicy | null>(null);
  const [showFeedbackQAModal, setShowFeedbackQAModal] = useState<boolean>(false);
  const [showAuditModal, setShowAuditModal] = useState<boolean>(false);
  const [feedbackInitialPolicyId, setFeedbackInitialPolicyId] = useState<string | undefined>(undefined);
  const [takedownTargetPolicy, setTakedownTargetPolicy] = useState<BenefitPolicy | null>(null);
  const [talkTrackTargetPolicy, setTalkTrackTargetPolicy] = useState<BenefitPolicy | null>(null);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filter States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('全部车型');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | BenefitCategory>('ALL');
  const [selectedOrderType, setSelectedOrderType] = useState<'ALL' | BenefitOrderType>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | 'ACTIVE' | 'TAKEN_DOWN'>('ACTIVE');

  // Fetch policies and feedbacks from backend
  const refreshBackendData = useCallback(async (tokenOverride?: string) => {
    const activeToken = tokenOverride || authToken;
    if (!activeToken) return;
    setIsLoadingData(true);
    try {
      const headers = { 'Authorization': `Bearer ${activeToken}` };
      // 1. Fetch policies
      const policyRes = await fetch('/api/policies', { headers });
      if (policyRes.ok) {
        const pData = await policyRes.json();
        if (pData.success && Array.isArray(pData.policies)) {
          setPolicies(pData.policies);
        }
      }

      // 2. Fetch feedbacks
      const fbRes = await fetch('/api/feedbacks', { headers });
      if (fbRes.ok) {
        const fbData = await fbRes.json();
        if (fbData.success && Array.isArray(fbData.feedbacks)) {
          setFeedbacks(fbData.feedbacks);
        }
      }

      // 3. Fetch users
      const usersRes = await fetch('/api/auth/users');
      if (usersRes.ok) {
        const uData = await usersRes.json();
        if (uData.success && Array.isArray(uData.users)) {
          setAllUsers(uData.users);
        }
      }
    } catch (err) {
      console.warn('Backend fetch error:', err);
    } finally {
      setIsLoadingData(false);
    }
  }, [authToken]);

  // Initial load
  useEffect(() => {
    if (!authToken) return;
    fetch('/api/auth/me', { headers: { 'Authorization': `Bearer ${authToken}` } })
      .then(async (res) => {
        if (!res.ok) throw new Error('session expired');
        const data = await res.json();
        if (data.success && data.user) {
          setCurrentUser(data.user);
          refreshBackendData(authToken);
        }
      })
      .catch(() => handleLogout());
  // The session must be checked whenever its token changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken]);

  // Login handler
  const handleLoginSuccess = (user: UserAccount, token: string) => {
    setCurrentUser(user);
    setAuthToken(token);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch (e) {
      // ignore
    }
    refreshBackendData(token);
    showToast(`欢迎登录，当前身份：${user.roleTitle}`);
  };

  // Logout handler
  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch (e) {
      // ignore
    }
  };

  // Publish / Update policies
  const handlePublishPolicies = async (drafts: Partial<BenefitPolicy>[]) => {
    if (policyToEdit) {
      // Editing existing policy
      const res = await fetch(`/api/policies/${policyToEdit.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken || ''}`
        },
        body: JSON.stringify({
          updatedPolicy: drafts[0],
          currentUser,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('政策已成功更新！');
        setPolicyToEdit(null);
        refreshBackendData();
      } else {
        showToast(data.message || '更新失败，请重试');
      }
    } else {
      // Creating new policies
      const res = await fetch('/api/policies', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken || ''}`
        },
        body: JSON.stringify({
          policies: drafts,
          currentUser,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`已成功宣发 ${data.policies?.length || 1} 条销售权益！`);
        refreshBackendData();
      } else {
        showToast(data.message || '宣发失败，请重试');
      }
    }
  };

  // Takedown policy
  const handleConfirmTakedown = async (policyId: string, reason: string) => {
    try {
      const res = await fetch(`/api/policies/${policyId}/takedown`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken || ''}`
        },
        body: JSON.stringify({
          takeDownReason: reason,
          currentUser,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('该政策已成功紧急下架！');
        setTakedownTargetPolicy(null);
        refreshBackendData();
      } else {
        showToast(data.message || '下架操作失败');
      }
    } catch (err) {
      showToast('下架操作失败');
    }
  };

  const handleOpenPolicy = async (policy: BenefitPolicy) => {
    setSelectedDetailPolicy(policy);
    try {
      const res = await fetch(`/api/policies/${policy.id}/view`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${authToken || ''}` },
      });
      const data = await res.json();
      if (data.success) {
        setPolicies((current) => current.map((item) => item.id === policy.id ? { ...item, readCount: data.readCount } : item));
      }
    } catch {
      // Reading must remain available even if the non-critical counter request fails.
    }
  };

  // Submit Feedback / Question
  const handleSubmitFeedback = async (payload: {
    policyId?: string;
    policyTitle?: string;
    vehicleModel?: string;
    question: string;
    category: PolicyFeedback['category'];
    submitterTag: string;
  }) => {
    const res = await fetch('/api/feedbacks', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken || ''}`
      },
      body: JSON.stringify({
        ...payload,
        currentUser,
      }),
    });
    const data = await res.json();
    if (data.success) {
      showToast('问题已成功提交！中台答复后将在此公开同步。');
      refreshBackendData();
    } else {
      showToast(data.message || '提问提交失败');
    }
  };

  // Admin Answer Feedback
  const handleAnswerFeedback = async (feedbackId: string, answer: string) => {
    const res = await fetch(`/api/feedbacks/${feedbackId}/answer`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken || ''}`
      },
      body: JSON.stringify({
        officialAnswer: answer,
        currentUser,
      }),
    });
    const data = await res.json();
    if (data.success) {
      showToast('官方公共答复已发布！全省门店均可查阅。');
      refreshBackendData();
    } else {
      showToast(data.message || '答复提交失败');
    }
  };

  // Toggle Pin Feedback
  const handleTogglePinFeedback = async (feedbackId: string) => {
    // 1. Optimistic update
    setFeedbacks((prev) =>
      prev.map((fb) =>
        fb.id === feedbackId ? { ...fb, isPinned: !fb.isPinned } : fb
      )
    );

    try {
      const res = await fetch(`/api/feedbacks/${feedbackId}/pin`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken || ''}`
        }
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || '置顶状态已更新');
      } else {
        showToast(data.message || '置顶操作失败');
      }
      await refreshBackendData();
    } catch (err) {
      console.error(err);
      showToast('网络请求失败');
      await refreshBackendData();
    }
  };

  // Delete Feedback
  const handleDeleteFeedback = async (feedbackId: string) => {
    try {
      const res = await fetch(`/api/feedbacks/${feedbackId}/answer`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${authToken || ''}`
        }
      });
      const data = await res.json();
      if (data.success) {
        showToast('公共答疑已撤回，原始问题已保留');
      } else {
        showToast(data.message || '删除失败');
      }
      await refreshBackendData();
    } catch (err) {
      console.error(err);
      showToast('删除操作失败');
      await refreshBackendData();
    }
  };

  // Filtered Policies
  const filteredPolicies = useMemo(() => {
    return policies.filter((policy) => {
      // 1. Status Filter
      if (selectedStatus === 'ACTIVE' && policy.status === 'TAKEN_DOWN') return false;
      if (selectedStatus === 'TAKEN_DOWN' && policy.status !== 'TAKEN_DOWN') return false;

      // 2. Category Filter
      if (selectedCategory !== 'ALL' && policy.category !== selectedCategory) return false;

      if (selectedOrderType !== 'ALL' && !(policy.orderTypes || ['NORMAL_ORDER']).includes(selectedOrderType)) return false;

      // 3. Vehicle Model Filter
      if (selectedModel !== '全部车型') {
        const matches = policy.vehicleModels.some(
          (m) => m === selectedModel || m === '全部车型' || m === '全系车型'
        );
        if (!matches) return false;
      }

      // 4. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = policy.title.toLowerCase().includes(q);
        const matchCode = policy.policyCode.toLowerCase().includes(q);
        const matchContent = policy.content.toLowerCase().includes(q);
        const matchModel = policy.vehicleModels.some((m) => m.toLowerCase().includes(q));
        if (!matchTitle && !matchCode && !matchContent && !matchModel) return false;
      }

      return true;
    });
  }, [policies, selectedStatus, selectedCategory, selectedOrderType, selectedModel, searchQuery]);

  // Pending questions count for Admin notification badge
  const pendingFeedbackCount = feedbacks.filter((f) => f.status === 'PENDING').length;

  // If not logged in, show clean 2-tier LoginScreen
  if (!currentUser) {
    return (
      <LoginScreen
        allUsers={allUsers}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  const isAdmin = currentUser.role === 'ADMIN';

  return (
    <div className="min-h-screen bg-[#0A0B0E] text-zinc-300 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#141722] border border-blue-500/40 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-fadeIn text-xs">
          <div className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
          <span className="font-medium">{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="text-zinc-400 hover:text-white ml-2">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <Header
        currentUser={currentUser}
        pendingFeedbackCount={pendingFeedbackCount}
        onOpenUploadModal={() => {
          setPolicyToEdit(null);
          setShowUploadModal(true);
        }}
        onOpenFeedbackQA={() => {
          setFeedbackInitialPolicyId(undefined);
          setShowFeedbackQAModal(true);
        }}
        onOpenAuditModal={() => setShowAuditModal(true)}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Role Top Workstation Banner */}
        <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-r from-[#121520] via-[#10121A] to-[#14121B] p-6 shadow-xl">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border flex items-center gap-1.5 ${
                  isAdmin 
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' 
                    : 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                }`}>
                  {isAdmin ? <Megaphone className="w-3.5 h-3.5 text-amber-400" /> : <Store className="w-3.5 h-3.5 text-blue-400" />}
                  <span>{currentUser.roleTitle}</span>
                </span>
                
                <span className="text-xs text-zinc-400">
                  {isAdmin ? '中台宣发与公共答疑工作台' : '一线门店政策速查与执行看板'}
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                {isAdmin 
                  ? '鸿蒙智行销售权益宣告与门店答疑中心' 
                  : '河北全省销售权益速查 · 官方话术与疑难解答'}
              </h2>

              <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl">
                {isAdmin 
                  ? '支持中台手动录入宣告发布销售权益、紧急下架与对全省门店提问进行权威公共答疑。' 
                  : '全省一线销售顾问通用看板，即时查阅问界/智界/享界最新直接补贴与内部暗补，一键复制谈判话术，遇到疑难问题向中台提问。'}
              </p>
            </div>

            {/* Quick Action Metrics / Buttons */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              
              {isAdmin ? (
                <>
                  <button
                    onClick={() => {
                      setPolicyToEdit(null);
                      setShowUploadModal(true);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>发布新政策 (手动录入)</span>
                  </button>

                  <button
                    onClick={() => {
                      setFeedbackInitialPolicyId(undefined);
                      setShowFeedbackQAModal(true);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <MessageSquarePlus className="w-4 h-4 text-amber-400" />
                    <span>公共答疑中心</span>
                    {pendingFeedbackCount > 0 && (
                      <span className="px-1.5 py-0.2 bg-amber-500 text-black rounded-full text-[10px] font-extrabold">
                        {pendingFeedbackCount} 待答复
                      </span>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setFeedbackInitialPolicyId(undefined);
                      setShowFeedbackQAModal(true);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span>提交问题与反馈</span>
                  </button>

                  <button
                    onClick={() => {
                      setFeedbackInitialPolicyId(undefined);
                      setShowFeedbackQAModal(true);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <MessageSquarePlus className="w-4 h-4 text-blue-400" />
                    <span>查阅中台公共答疑 ({feedbacks.filter(f => f.status === 'ANSWERED').length})</span>
                  </button>
                </>
              )}

            </div>

          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-white/10 text-xs">
            <div className="bg-white/5 p-3 rounded-xl border border-white/5">
              <span className="text-zinc-400 text-[11px] block">有效在行政策</span>
              <span className="text-lg font-bold text-white mt-0.5 block">
                {policies.filter(p => p.status === 'ACTIVE').length} 项
              </span>
            </div>

            <div className="bg-white/5 p-3 rounded-xl border border-white/5">
              <span className="text-zinc-400 text-[11px] block">直接公开补贴</span>
              <span className="text-lg font-bold text-emerald-400 mt-0.5 block">
                {policies.filter(p => p.category === 'DIRECT_SUBSIDY' && p.status === 'ACTIVE').length} 项
              </span>
            </div>

            <div className="bg-white/5 p-3 rounded-xl border border-white/5">
              <span className="text-zinc-400 text-[11px] block">内部暗补特惠</span>
              <span className="text-lg font-bold text-amber-400 mt-0.5 block">
                {policies.filter(p => p.category === 'DARK_SUBSIDY' && p.status === 'ACTIVE').length} 项
              </span>
            </div>

            <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-zinc-400 text-[11px] block">政策执行问答</span>
                <span className="text-lg font-bold text-blue-400 mt-0.5 block">
                  {feedbacks.length} 条
                </span>
              </div>
              <button
                onClick={() => refreshBackendData()}
                disabled={isLoadingData}
                className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                title="刷新数据"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin text-blue-400' : ''}`} />
              </button>
            </div>
          </div>

        </div>

        {/* Filter Controls */}
        <div className="bg-[#0F1116] border border-white/10 rounded-2xl p-4 space-y-4 shadow-lg">
          
          {/* Top Filter Line: Search & Status & Category */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            
            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  selectedCategory === 'ALL'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-white/5 text-zinc-400 hover:text-zinc-200 hover:bg-white/10'
                }`}
              >
                全部权益 ({policies.length})
              </button>

              <button
                onClick={() => setSelectedCategory('DIRECT_SUBSIDY')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                  selectedCategory === 'DIRECT_SUBSIDY'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-white/5 text-zinc-400 hover:text-zinc-200 hover:bg-white/10'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>直接补贴 (公开)</span>
              </button>

              <button
                onClick={() => setSelectedCategory('DARK_SUBSIDY')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                  selectedCategory === 'DARK_SUBSIDY'
                    ? 'bg-amber-500 text-black font-bold shadow-md'
                    : 'bg-white/5 text-zinc-400 hover:text-zinc-200 hover:bg-white/10'
                }`}
              >
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>内部暗补 (保密)</span>
              </button>

              {isAdmin && (
                <button
                  onClick={() => setSelectedStatus(selectedStatus === 'TAKEN_DOWN' ? 'ACTIVE' : 'TAKEN_DOWN')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                    selectedStatus === 'TAKEN_DOWN'
                      ? 'bg-rose-600 text-white'
                      : 'bg-white/5 text-zinc-400 hover:text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span>已下架政策 ({policies.filter(p => p.status === 'TAKEN_DOWN').length})</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] text-zinc-500 mr-1">订单类型:</span>
              <button
                onClick={() => setSelectedOrderType('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${selectedOrderType === 'ALL' ? 'bg-violet-600 text-white' : 'bg-white/5 text-zinc-400 hover:text-white'}`}
              >
                全部
              </button>
              {BENEFIT_ORDER_TYPE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setSelectedOrderType(option.value)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${selectedOrderType === option.value ? 'bg-violet-600 text-white' : 'bg-white/5 text-zinc-400 hover:text-white'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索政策标题、金额、车型..."
                className="w-full pl-9 pr-4 py-2 bg-[#16181F] border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

          </div>

          {/* Vehicle Model Pills & Five Realms Matrix */}
          <div className="space-y-2 pt-1 border-t border-white/5">
            {/* Five Realms Quick Brands */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-[11px] no-scrollbar">
              <span className="text-zinc-500 font-semibold shrink-0 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                五界品牌:
              </span>
              <button
                onClick={() => setSelectedModel('全部车型')}
                className={`px-2 py-0.5 rounded-md font-medium whitespace-nowrap transition-all cursor-pointer ${
                  selectedModel === '全部车型'
                    ? 'bg-blue-600 text-white font-bold'
                    : 'bg-white/5 text-zinc-400 hover:text-white'
                }`}
              >
                全部五界车型
              </button>
              {HIMA_VEHICLE_SERIES.map((series) => {
                const isBrandActive = series.models.includes(selectedModel);
                return (
                  <button
                    key={series.brand}
                    onClick={() => {
                      // If already active, select the first model of this brand
                      setSelectedModel(series.models[0]);
                    }}
                    className={`px-2 py-0.5 rounded-md font-medium whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 ${
                      isBrandActive
                        ? 'bg-blue-600/30 text-blue-300 border border-blue-500/50 font-bold'
                        : 'bg-white/5 text-zinc-400 hover:text-zinc-200 border border-white/5'
                    }`}
                    title={`${series.cooperation} · ${series.description}`}
                  >
                    <span>{series.brand}</span>
                    <span className="text-[9px] opacity-70">({series.models.length})</span>
                  </button>
                );
              })}
            </div>

            {/* Detailed Models Filter Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
              <span className="text-zinc-500 text-[11px] font-medium shrink-0 flex items-center gap-1 mr-1">
                <Car className="w-3.5 h-3.5 text-blue-400" />
                车型速选:
              </span>
              {VEHICLE_MODELS.map((model) => {
                const isSelected = selectedModel === model;
                return (
                  <button
                    key={model}
                    onClick={() => setSelectedModel(model)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600/20 text-blue-400 border border-blue-500/40 font-bold'
                        : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 border border-transparent'
                    }`}
                  >
                    {model}
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        {/* Policies Grid */}
        {filteredPolicies.length === 0 ? (
          <div className="bg-[#0F1116] border border-white/10 rounded-2xl p-12 text-center space-y-4 shadow-lg">
            <Car className="w-12 h-12 text-zinc-600 mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">暂无发布中的销售权益政策</h3>
              <p className="text-xs text-zinc-400">
                {isAdmin
                  ? '当前数据库无历史或模拟数据，点击下方按钮即可手动录入发布最新销售政策。'
                  : '当前暂无已生效的销售权益政策，请等待营销管理中台宣告发布。'}
              </p>
            </div>
            {isAdmin && (
              <div className="pt-2 flex items-center justify-center gap-3">
                <button
                  onClick={() => {
                    setPolicyToEdit(null);
                    setShowUploadModal(true);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all cursor-pointer flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>手动发布第一条新政策</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPolicies.map((policy) => (
              <PolicyCard
                key={policy.id}
                policy={policy}
                currentUser={currentUser}
                onViewDetails={handleOpenPolicy}
                onCopyTalkTrack={(p) => setTalkTrackTargetPolicy(p)}
                onAskFeedback={(p) => {
                  setFeedbackInitialPolicyId(p.id);
                  setShowFeedbackQAModal(true);
                }}
                onEditPolicy={(p) => {
                  setPolicyToEdit(p);
                  setShowUploadModal(true);
                }}
                onTakedown={(p) => setTakedownTargetPolicy(p)}
              />
            ))}
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#0A0C10] py-6 mt-12 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-400">鸿蒙智行 (HIMA) · 销售权益宣告与公共答疑平台</span>
            <span>·</span>
            <span>极简双级通用架构</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span>当前登录账号：{currentUser.name} ({currentUser.roleTitle})</span>
            <button
              onClick={handleLogout}
              className="text-zinc-400 hover:text-rose-400 underline underline-offset-2 transition-colors cursor-pointer"
            >
              退出登录
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      
      {/* 1. Policy Detail Modal */}
      {selectedDetailPolicy && (
        <PolicyDetailModal
          policy={selectedDetailPolicy}
          currentUser={currentUser}
          onClose={() => setSelectedDetailPolicy(null)}
          onCopyTalkTrack={(p) => {
            setSelectedDetailPolicy(null);
            setTalkTrackTargetPolicy(p);
          }}
          onAskFeedback={(p) => {
            setSelectedDetailPolicy(null);
            setFeedbackInitialPolicyId(p.id);
            setShowFeedbackQAModal(true);
          }}
          onEditPolicy={(p) => {
            setSelectedDetailPolicy(null);
            setPolicyToEdit(p);
            setShowUploadModal(true);
          }}
          onTakedown={(p) => {
            setSelectedDetailPolicy(null);
            setTakedownTargetPolicy(p);
          }}
        />
      )}

      {/* 2. Policy Upload & OCR Modal */}
      {showUploadModal && (
        <PolicyUploadOCRModal
          currentUser={currentUser}
          onClose={() => {
            setShowUploadModal(false);
            setPolicyToEdit(null);
          }}
          onPublishPolicies={handlePublishPolicies}
          initialPolicyToEdit={policyToEdit}
        />
      )}

      {/* 3. Feedback and Public Q&A Modal */}
      {showFeedbackQAModal && (
        <FeedbackQAModal
          currentUser={currentUser}
          feedbacks={feedbacks}
          policies={policies}
          initialPolicyId={feedbackInitialPolicyId}
          onClose={() => setShowFeedbackQAModal(false)}
          onSubmitFeedback={handleSubmitFeedback}
          onAnswerFeedback={handleAnswerFeedback}
          onTogglePin={isAdmin ? handleTogglePinFeedback : undefined}
          onDeleteFeedback={isAdmin ? handleDeleteFeedback : undefined}
        />
      )}

      {/* 4. Emergency Takedown Modal */}
      {takedownTargetPolicy && (
        <EmergencyTakedownModal
          policy={takedownTargetPolicy}
          currentUser={currentUser}
          onClose={() => setTakedownTargetPolicy(null)}
          onConfirmTakedown={handleConfirmTakedown}
        />
      )}

      {/* 5. Talk Track Fast Copy Modal */}
      {talkTrackTargetPolicy && (
        <TalkTrackModal
          policy={talkTrackTargetPolicy}
          onClose={() => setTalkTrackTargetPolicy(null)}
        />
      )}

      {/* 6. System Audit & Huawei Cloud Deployment Center Modal */}
      {showAuditModal && (
        <TraceAuditModal
          currentUser={currentUser}
          authToken={authToken}
          onClose={() => setShowAuditModal(false)}
          onRefreshData={refreshBackendData}
          onShowToast={showToast}
        />
      )}

    </div>
  );
}
