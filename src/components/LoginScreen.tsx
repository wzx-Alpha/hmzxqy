import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Eye, 
  Lock, 
  KeyRound, 
  UserCheck, 
  ArrowRight, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  Megaphone,
  Store,
  ChevronRight,
  EyeOff
} from 'lucide-react';
import { UserAccount, UserRole } from '../types';

interface LoginScreenProps {
  allUsers: UserAccount[];
  onLoginSuccess: (user: UserAccount, token: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ allUsers, onLoginSuccess }) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('STORE');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const currentUser = allUsers.find(u => u.role === selectedRole) || allUsers[0];

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    setErrorMessage(null);
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setErrorMessage('请输入登录口令');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: selectedRole,
          password: password.trim(),
        }),
      });

      const data = await response.json();

      if (data.success && data.user) {
        onLoginSuccess(data.user, data.token);
      } else {
        setErrorMessage(data.message || '口令错误，请重新输入');
      }
    } catch (err) {
      // Fallback verification
      const expected = selectedRole === 'ADMIN' ? 'hmzxdmdm' : 'hmzx2026';
      if (password === expected) {
        onLoginSuccess(currentUser, `token_${currentUser.id}`);
      } else {
        setErrorMessage('口令错误，请重新输入');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090A0E] text-zinc-300 flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden font-sans">
      {/* Ambient background glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[350px] bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-12 right-1/4 w-[450px] h-[300px] bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div className="relative w-full max-w-3xl bg-[#111319] border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-fadeIn">
        
        {/* Top Header Banner */}
        <div className="p-6 sm:p-8 border-b border-white/5 bg-[#0D0F14] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center font-black text-white text-xl shadow-lg shadow-blue-600/30">
              智
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-white tracking-wide">
                  鸿蒙智行 · 销售权益宣告与答疑平台
                </h1>
                <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30 font-semibold">
                  通用双级架构
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                中台宣发管理端（政策宣告与公共答疑） · 一线门店查阅端（政策速查与问题反馈）
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-zinc-400 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5 self-start sm:self-auto">
            <Lock className="w-3.5 h-3.5 text-blue-400" />
            <span>选择账号类型并输入口令</span>
          </div>
        </div>

        {/* 2-Role Cards Selector */}
        <div className="p-6 sm:p-8 space-y-6">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Level 1: STORE (门店查阅与问题反馈) */}
            <button
              type="button"
              onClick={() => handleRoleSelect('STORE')}
              className={`p-5 rounded-xl border text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                selectedRole === 'STORE'
                  ? 'bg-blue-600/10 border-blue-500/60 shadow-lg ring-2 ring-blue-500/40 text-white'
                  : 'bg-white/5 border-white/5 hover:bg-white/10 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg ${selectedRole === 'STORE' ? 'bg-blue-600 text-white' : 'bg-white/10 text-zinc-400'}`}>
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-zinc-100">一线门店端 (通用)</h3>
                      <span className="text-[11px] text-zinc-400">销售顾问 / 交付专员 / 店长</span>
                    </div>
                  </div>
                  {selectedRole === 'STORE' && (
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-blue-400 bg-blue-500/20 px-2 py-0.5 rounded border border-blue-500/30">
                      <UserCheck className="w-3 h-3" />
                      当前选中
                    </span>
                  )}
                </div>

                <div className="text-xs text-zinc-400 leading-relaxed mt-3 space-y-1">
                  <p className="flex items-center gap-1.5 text-zinc-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <strong>政策与权益速查</strong>：按车型即时查阅有效政策与话术
                  </p>
                  <p className="flex items-center gap-1.5 text-zinc-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <strong>提问与反馈</strong>：遇到执行疑难或特殊客户一键向中台反馈
                  </p>
                  <p className="flex items-center gap-1.5 text-zinc-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <strong>查阅公共答疑</strong>：查看中台官方统一解答与精选FAQ
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-500">
                <span>通用查阅模式</span>
                <span className="text-blue-400 font-semibold flex items-center">点击选择 <ChevronRight className="w-3 h-3" /></span>
              </div>
            </button>

            {/* Level 2: ADMIN (中台政策宣发与答疑) */}
            <button
              type="button"
              onClick={() => handleRoleSelect('ADMIN')}
              className={`p-5 rounded-xl border text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                selectedRole === 'ADMIN'
                  ? 'bg-amber-500/10 border-amber-500/60 shadow-lg ring-2 ring-amber-500/40 text-white'
                  : 'bg-white/5 border-white/5 hover:bg-white/10 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg ${selectedRole === 'ADMIN' ? 'bg-amber-500 text-black' : 'bg-white/10 text-zinc-400'}`}>
                      <Megaphone className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-zinc-100">中台管理端 (通用)</h3>
                      <span className="text-[11px] text-amber-300/80">政策管理 / 营销中台</span>
                    </div>
                  </div>
                  {selectedRole === 'ADMIN' && (
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">
                      <UserCheck className="w-3 h-3" />
                      当前选中
                    </span>
                  )}
                </div>

                <div className="text-xs text-zinc-400 leading-relaxed mt-3 space-y-1">
                  <p className="flex items-center gap-1.5 text-zinc-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <strong>政策宣告发布</strong>：支持红头截图AI智能解析拆分或直接录入
                  </p>
                  <p className="flex items-center gap-1.5 text-zinc-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <strong>下架与版本管理</strong>：随时下架过期/调整中的政策并同步全员
                  </p>
                  <p className="flex items-center gap-1.5 text-zinc-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <strong>公共统一答疑</strong>：公开回复门店提问，置顶全员精选FAQ
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-500">
                <span>管理宣发模式</span>
                <span className="text-amber-400 font-semibold flex items-center">点击选择 <ChevronRight className="w-3 h-3" /></span>
              </div>
            </button>

          </div>

          {/* Password Input Form */}
          <form onSubmit={handleSubmit} className="bg-[#0E1015] p-5 rounded-xl border border-white/5 space-y-4">
            
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-blue-400" />
                <span>口令验证 · 登录【{currentUser.roleTitle}】</span>
              </label>
            </div>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder="请输入登录口令"
                className="w-full bg-[#16181F] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors pr-10 font-mono"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full font-semibold py-3 px-4 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 text-sm cursor-pointer ${
                selectedRole === 'ADMIN'
                  ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/20'
                  : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30'
              }`}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>正在登录...</span>
                </>
              ) : (
                <>
                  <span>进入【{selectedRole === 'ADMIN' ? '中台宣发管理端' : '一线门店查阅端'}】</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

          </form>

        </div>

      </div>

      {/* Footer Info */}
      <div className="text-center mt-6 text-xs text-zinc-500">
        鸿蒙智行 (HIMA) · 销售权益宣告与公共答疑平台 · 极简通用架构
      </div>
    </div>
  );
};
