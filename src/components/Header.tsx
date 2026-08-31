import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Sparkles, 
  HelpCircle, 
  MessageSquarePlus, 
  Megaphone, 
  Store, 
  LogOut, 
  ChevronDown, 
  Plus, 
  RefreshCw, 
  UserCheck, 
  Car,
  Layers,
  Server,
  Database
} from 'lucide-react';
import { UserAccount, UserRole } from '../types';

interface HeaderProps {
  currentUser: UserAccount;
  allUsers?: UserAccount[];
  pendingFeedbackCount: number;
  onOpenUploadModal: () => void;
  onOpenFeedbackQA: () => void;
  onOpenAuditModal: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  pendingFeedbackCount,
  onOpenUploadModal,
  onOpenFeedbackQA,
  onOpenAuditModal,
  onLogout,
}) => {
  const [showDropdown, setShowDropdown] = useState(false);

  const isAdmin = currentUser.role === 'ADMIN';

  return (
    <header className="bg-[#0D0F14] border-b border-white/10 sticky top-0 z-40 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center font-black text-white text-base shadow-md shadow-blue-600/30 shrink-0">
              智
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-white tracking-tight flex items-center gap-2">
                  <span>鸿蒙智行 · 销售权益宣告与答疑平台</span>
                </h1>
                <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 font-semibold border border-blue-500/30">
                  安全双级架构
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 hidden md:block">
                中台销售政策宣发 · 门店权益速查 · 官方统一答疑与执行反馈
              </p>
            </div>
          </div>

          {/* Center Actions / Quick Buttons */}
          <div className="flex items-center gap-2.5">
            
            {/* Feedback & Q&A Center Button */}
            <button
              onClick={onOpenFeedbackQA}
              className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer border ${
                pendingFeedbackCount > 0 && isAdmin
                  ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/40 ring-1 ring-amber-500/30'
                  : 'bg-white/5 hover:bg-white/10 text-zinc-300 border-white/10 hover:text-white'
              }`}
            >
              <MessageSquarePlus className="w-4 h-4 text-blue-400" />
              <span className="hidden sm:inline">政策答疑与反馈</span>
              <span className="sm:hidden">答疑反馈</span>
              {pendingFeedbackCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  isAdmin ? 'bg-amber-500 text-black' : 'bg-blue-600 text-white'
                }`}>
                  {pendingFeedbackCount}
                </span>
              )}
            </button>

            {/* Audit & Cloud Deployment Button */}
            <button
              onClick={onOpenAuditModal}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              title="查看全量操作审计日志、华为云公网部署与容灾备份"
            >
              <Server className="w-4 h-4 text-emerald-400" />
              <span className="hidden md:inline">溯源审计与华为云部署</span>
              <span className="md:hidden">审计/部署</span>
            </button>

            {/* If ADMIN: Show "宣发新政策" button */}
            {isAdmin && (
              <button
                onClick={onOpenUploadModal}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">宣发新政策</span>
                <span className="sm:hidden">宣发</span>
              </button>
            )}

            {/* User Profile & Account Logout Menu */}
            <div className="relative">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className={`flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border transition-all cursor-pointer ${
                  isAdmin
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                    : 'bg-blue-500/10 border-blue-500/30 text-blue-300 hover:bg-blue-500/20'
                }`}
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                  isAdmin ? 'bg-amber-500 text-black' : 'bg-blue-600 text-white'
                }`}>
                  {isAdmin ? <Megaphone className="w-4 h-4" /> : <Store className="w-4 h-4" />}
                </div>

                <div className="text-left hidden sm:block">
                  <div className="text-xs font-bold text-white flex items-center gap-1">
                    <span>{currentUser.name}</span>
                    <ChevronDown className="w-3 h-3 text-zinc-400" />
                  </div>
                  <div className="text-[10px] text-zinc-400">
                    {isAdmin ? '中台宣发/答疑管理' : '一线门店查阅/反馈'}
                  </div>
                </div>
              </button>

              {/* Dropdown Menu */}
              {showDropdown && (
                <div className="absolute right-0 mt-2 w-72 bg-[#12141B] border border-white/10 rounded-2xl shadow-2xl p-3 space-y-3 z-50 animate-fadeIn">
                  
                  {/* Current Active Info */}
                  <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{currentUser.name}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                        isAdmin ? 'bg-amber-500 text-black' : 'bg-blue-600 text-white'
                      }`}>
                        {isAdmin ? '中台管理端' : '门店查阅端'}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400 leading-snug">
                      {currentUser.department}
                    </div>
                    <div className="text-[10px] text-zinc-500 pt-1 border-t border-white/5">
                      {currentUser.description}
                    </div>
                  </div>

                  {/* Quick Audit & Backup in menu */}
                  <button
                    onClick={() => {
                      setShowDropdown(false);
                      onOpenAuditModal();
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-zinc-300 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Database className="w-3.5 h-3.5 text-blue-400" />
                      <span>数据溯源与华为云部署指南</span>
                    </div>
                    <span className="text-[10px] text-zinc-500">查看</span>
                  </button>

                  {/* Security Notice: Accounts are isolated */}
                  <div className="px-1 py-1 text-[11px] text-zinc-400 flex items-start gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                    <span>中台管理与一线门店账号权限独立隔离，切换身份需退出并重新输入口令鉴权。</span>
                  </div>

                  {/* Logout Button */}
                  <div className="pt-2 border-t border-white/5">
                    <button
                      onClick={() => {
                        setShowDropdown(false);
                        onLogout();
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>退出当前账号 / 切换身份</span>
                    </button>
                  </div>

                </div>
              )}

            </div>

          </div>

        </div>
      </div>
    </header>
  );
};
