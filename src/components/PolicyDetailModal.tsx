import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  Lock, 
  Calendar, 
  Car, 
  ShieldCheck, 
  ShieldAlert, 
  Copy, 
  Check, 
  MessageSquarePlus, 
  AlertTriangle, 
  Edit3, 
  FileText,
  Clock,
  Send,
  History,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { BenefitPolicy, UserAccount, BENEFIT_ORDER_TYPE_OPTIONS } from '../types';

interface PolicyDetailModalProps {
  policy: BenefitPolicy | null;
  currentUser: UserAccount;
  onClose: () => void;
  onCopyTalkTrack: (policy: BenefitPolicy) => void;
  onAskFeedback: (policy: BenefitPolicy) => void;
  onEditPolicy?: (policy: BenefitPolicy) => void;
  onTakedown?: (policy: BenefitPolicy) => void;
}

export const PolicyDetailModal: React.FC<PolicyDetailModalProps> = ({
  policy,
  currentUser,
  onClose,
  onCopyTalkTrack,
  onAskFeedback,
  onEditPolicy,
  onTakedown,
}) => {
  const [copied, setCopied] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  if (!policy) return null;

  const isAdmin = currentUser.role === 'ADMIN';
  const isDarkSubsidy = policy.category === 'DARK_SUBSIDY';
  const isTakenDown = policy.status === 'TAKEN_DOWN';
  const versionHistory = policy.versionHistory || [];

  const handleCopy = () => {
    const orderTypes = (policy.orderTypes?.length ? policy.orderTypes : ['NORMAL_ORDER'])
      .map((type) => BENEFIT_ORDER_TYPE_OPTIONS.find((item) => item.value === type)?.label || type)
      .join(' / ');
    const text = `【${policy.title}】\n适用车型：${policy.vehicleModels.join(' / ')}\n订单类型：${orderTypes}\n权益金额：${policy.value}\n权益方案：${policy.content}\n适用条件：${policy.eligibility}\n有效期：${policy.startDate} 至 ${policy.endDate}\n【销售执行话术】\n${policy.internalBriefing || '请按官方规范向客户介绍。'}\n【注意事项与红线】\n${policy.precautions || '严格遵守价格规范。'}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#12141B] border border-white/10 w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-6 border-b border-white/10 bg-[#0F1116] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${
              isDarkSubsidy ? 'bg-amber-500/20 text-amber-300' : 'bg-blue-600/20 text-blue-400'
            }`}>
              {isDarkSubsidy ? <Lock className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                  isDarkSubsidy ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}>
                  {isDarkSubsidy ? '内部暗补 (保密)' : '直接补贴 (公开)'}
                </span>
                <span className="text-xs text-zinc-500 font-mono">{policy.policyCode}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-mono text-zinc-400">
                  {policy.version || 'V1.0'}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white mt-1">{policy.title}</h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-zinc-300">
          
          {/* Taken Down Alert */}
          {isTakenDown && (
            <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-rose-400" />
              <div>
                <h4 className="font-bold text-sm">此项政策已被中台紧急下架停止执行</h4>
                <p className="mt-1 text-xs text-rose-300/90 leading-relaxed">
                  下架原因：{policy.takeDownReason || '中台统一调整'} · 下架时间：{policy.takeDownTime}
                </p>
              </div>
            </div>
          )}

          {/* Core Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            
            {/* Value */}
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-1">
              <span className="text-[11px] text-zinc-500 font-medium">权益金额 / 补贴标准</span>
              <div className="text-base font-extrabold text-white">{policy.value}</div>
            </div>

            <div className="p-3.5 rounded-xl bg-violet-500/10 border border-violet-400/20 space-y-1">
              <span className="text-[11px] text-zinc-400 font-medium">订单类型权益</span>
              <div className="font-bold text-violet-100 flex flex-wrap gap-1">
                {(policy.orderTypes?.length ? policy.orderTypes : ['NORMAL_ORDER']).map((type) => (
                  <span key={type}>{BENEFIT_ORDER_TYPE_OPTIONS.find((item) => item.value === type)?.label || type}</span>
                ))}
              </div>
            </div>

            {/* Models */}
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-1">
              <span className="text-[11px] text-zinc-500 font-medium">适用车型</span>
              <div className="font-bold text-zinc-100 flex items-center gap-1">
                <Car className="w-3.5 h-3.5 text-blue-400" />
                <span>{policy.vehicleModels.join(' / ')}</span>
              </div>
            </div>

            {/* Validity */}
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-1">
              <span className="text-[11px] text-zinc-500 font-medium">政策执行周期</span>
              <div className="font-bold text-zinc-100 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                <span>{policy.startDate} 至 {policy.endDate}</span>
              </div>
            </div>

          </div>

          {/* Scheme Content */}
          <div className="p-4 rounded-xl bg-[#16181F] border border-white/5 space-y-2">
            <h4 className="font-bold text-white text-xs flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-blue-400" />
              <span>完整权益方案说明</span>
            </h4>
            <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
              {policy.content}
            </p>
          </div>

          {/* Eligibility */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-1.5">
            <span className="font-bold text-white text-xs">适用客户条件：</span>
            <p className="text-xs text-zinc-300 leading-relaxed">
              {policy.eligibility || '符合大定锁单条件的客户'}
            </p>
          </div>

          {/* Sales Talk Track Box */}
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-blue-300 text-xs flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-400" />
                <span>一线销售顾问推荐执行话术</span>
              </h4>
              <button
                onClick={handleCopy}
                className="text-[11px] text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? '已复制话术' : '一键复制话术'}</span>
              </button>
            </div>
            <p className="text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap bg-black/20 p-3 rounded-lg">
              {policy.internalBriefing || '建议直接对客户宣导此项权益与华为高阶智能化核心卖点。'}
            </p>
          </div>

          {/* Compliance & Precautions */}
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1.5">
            <h4 className="font-bold text-amber-300 text-xs flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>注意事项与合规红线</span>
            </h4>
            <p className="text-xs text-amber-200/90 leading-relaxed whitespace-pre-wrap">
              {policy.precautions || '请严格按照合规要求执行，禁止超范围承诺。'}
            </p>
          </div>

          {/* Version History & Traceability Accordion */}
          <div className="border border-white/10 rounded-xl overflow-hidden bg-black/20">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full p-3.5 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-blue-400" />
                <span className="font-bold text-white text-xs">政策修订与版本溯源链 ({versionHistory.length > 0 ? versionHistory.length : 1} 次存证)</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-300">防篡改存证</span>
              </div>
              {showHistory ? <ChevronUp className="w-4 h-4 text-zinc-400" /> : <ChevronDown className="w-4 h-4 text-zinc-400" />}
            </button>

            {showHistory && (
              <div className="p-4 pt-1 border-t border-white/5 space-y-3 bg-[#0F1116]">
                {versionHistory.length === 0 ? (
                  <div className="text-zinc-500 text-xs p-2">
                    当前为初始版本 (V1.0)，由中台首次宣告发布，暂无历史修改记录。
                  </div>
                ) : (
                  <div className="space-y-3">
                    {versionHistory.map((rec, idx) => (
                      <div key={rec.id || idx} className="p-3 rounded-lg bg-white/5 border border-white/5 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-blue-600/30 text-blue-300 font-mono font-bold text-[10px]">
                              {rec.version}
                            </span>
                            <span className="font-semibold text-white">{rec.changeLog || '政策内容修订'}</span>
                          </div>
                          <span className="text-[10px] text-zinc-500 font-mono">{rec.timestamp}</span>
                        </div>
                        <div className="text-[11px] text-zinc-400 flex items-center justify-between pt-1">
                          <span>修订人：{rec.operatorName} ({rec.operatorRole})</span>
                          <span className="font-mono text-zinc-500">金额快照: {rec.snapshot?.value || policy.value}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-white/10 bg-[#0F1116] flex items-center justify-between gap-3">
          
          {/* Ask feedback button */}
          <button
            onClick={() => {
              onClose();
              onAskFeedback(policy);
            }}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4 text-amber-400" />
            <span>对此政策提问反馈</span>
          </button>

          <div className="flex items-center gap-2">
            {isAdmin && onEditPolicy && !isTakenDown && (
              <button
                onClick={() => {
                  onClose();
                  onEditPolicy(policy);
                }}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                <span>编辑政策</span>
              </button>
            )}

            {isAdmin && onTakedown && !isTakenDown && (
              <button
                onClick={() => {
                  onClose();
                  onTakedown(policy);
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>紧急下架</span>
              </button>
            )}

            <button
              onClick={handleCopy}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? '已复制' : '复制全案话术'}</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
