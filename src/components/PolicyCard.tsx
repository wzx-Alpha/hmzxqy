import React from 'react';
import { 
  Sparkles, 
  Lock, 
  Calendar, 
  Car, 
  ChevronRight, 
  MessageSquarePlus, 
  Eye, 
  AlertTriangle, 
  ShieldAlert, 
  Edit3, 
  Trash2, 
  FileText,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { BenefitPolicy, UserAccount } from '../types';

interface PolicyCardProps {
  policy: BenefitPolicy;
  currentUser: UserAccount;
  onViewDetails: (policy: BenefitPolicy) => void;
  onCopyTalkTrack: (policy: BenefitPolicy) => void;
  onAskFeedback: (policy: BenefitPolicy) => void;
  onEditPolicy?: (policy: BenefitPolicy) => void;
  onTakedown?: (policy: BenefitPolicy) => void;
  onDeletePolicy?: (policyId: string) => void;
}

export const PolicyCard: React.FC<PolicyCardProps> = ({
  policy,
  currentUser,
  onViewDetails,
  onCopyTalkTrack,
  onAskFeedback,
  onEditPolicy,
  onTakedown,
  onDeletePolicy,
}) => {
  const isAdmin = currentUser.role === 'ADMIN';
  const isDarkSubsidy = policy.category === 'DARK_SUBSIDY';
  const isTakenDown = policy.status === 'TAKEN_DOWN';
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState<boolean>(false);

  return (
    <div
      className={`group relative rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-lg hover:shadow-2xl hover:border-white/20 ${
        isTakenDown
          ? 'bg-[#121318]/60 border-rose-500/20 opacity-75'
          : isDarkSubsidy
          ? 'bg-[#141210] border-amber-500/30 hover:border-amber-500/50'
          : 'bg-[#10131B] border-blue-500/20 hover:border-blue-500/40'
      }`}
    >
      {/* Top Accent Strip */}
      <div className={`h-1 w-full ${
        isTakenDown ? 'bg-rose-500' : isDarkSubsidy ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-blue-600 to-cyan-500'
      }`} />

      {/* Card Body */}
      <div className="p-5 space-y-3.5 flex-1">
        
        {/* Top Badges */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Category Tag */}
            {isDarkSubsidy ? (
              <span className="px-2.5 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/40 font-bold text-[11px] flex items-center gap-1">
                <Lock className="w-3 h-3" />
                内部暗补 (保密)
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 font-bold text-[11px] flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                直接补贴 (公开)
              </span>
            )}

            {/* Taken Down Tag */}
            {isTakenDown && (
              <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold text-[10px] flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                已紧急下架
              </span>
            )}
          </div>

          <span className="text-[11px] text-zinc-500 font-mono">
            {policy.policyCode}
          </span>
        </div>

        {/* Title */}
        <h3 
          onClick={() => onViewDetails(policy)}
          className="text-base font-bold text-white group-hover:text-blue-400 transition-colors leading-snug cursor-pointer line-clamp-2"
        >
          {policy.title}
        </h3>

        {/* Vehicle Models Chips */}
        <div className="flex flex-wrap gap-1.5">
          {policy.vehicleModels.map((model) => (
            <span
              key={model}
              className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-zinc-300 text-[11px] font-medium flex items-center gap-1"
            >
              <Car className="w-3 h-3 text-blue-400" />
              {model}
            </span>
          ))}
        </div>

        {/* Value Highlight Box */}
        <div className={`p-3 rounded-xl border flex items-center justify-between ${
          isDarkSubsidy 
            ? 'bg-amber-500/10 border-amber-500/20 text-amber-300' 
            : 'bg-blue-500/10 border-blue-500/20 text-blue-300'
        }`}>
          <div className="text-[11px] text-zinc-400 font-medium">权益金额 / 补贴标准</div>
          <div className="text-sm font-extrabold tracking-tight">{policy.value}</div>
        </div>

        {/* Content Brief */}
        <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
          {policy.content}
        </p>

        {/* Validity Dates */}
        <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1 border-t border-white/5">
          <div className="flex items-center gap-1">
            <Calendar className="w-3 h-3 text-zinc-400" />
            <span>有效期: {policy.startDate} 至 {policy.endDate}</span>
          </div>
          <span className="text-zinc-500">发布方: {policy.creatorName}</span>
        </div>

      </div>

      {/* Card Footer Actions */}
      <div className="px-5 py-3.5 bg-black/30 border-t border-white/5 flex items-center justify-between gap-2">
        
        {/* Left Actions: Details & Talk Track */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onViewDetails(policy)}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-blue-400" />
            <span>详情与话术</span>
          </button>

          {/* Quick Ask feedback button */}
          <button
            onClick={() => onAskFeedback(policy)}
            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
            title="对此政策提交疑问与反馈"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-amber-400" />
            <span>提问反馈</span>
          </button>
        </div>

        {/* Right Actions for Admin: Edit / Takedown / Delete */}
        {isAdmin ? (
          <div className="flex items-center gap-1.5">
            {onEditPolicy && !isTakenDown && (
              <button
                onClick={() => onEditPolicy(policy)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white text-xs transition-colors cursor-pointer"
                title="编辑政策"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}

            {onTakedown && !isTakenDown && (
              <button
                onClick={() => onTakedown(policy)}
                className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-[11px] font-semibold transition-colors cursor-pointer flex items-center gap-1"
                title="紧急下架"
              >
                <AlertTriangle className="w-3 h-3" />
                <span>下架</span>
              </button>
            )}

            {onDeletePolicy && (
              showDeleteConfirm ? (
                <div className="flex items-center gap-1 bg-rose-950/80 border border-rose-500/40 rounded-lg px-2 py-0.5 animate-fadeIn">
                  <span className="text-[10px] text-rose-300 font-medium">删政策?</span>
                  <button
                    onClick={() => {
                      onDeletePolicy(policy.id);
                      setShowDeleteConfirm(false);
                    }}
                    className="px-1.5 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold transition-colors cursor-pointer"
                  >
                    确定
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="text-[10px] text-zinc-400 hover:text-zinc-200 px-1 py-0.5 cursor-pointer"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title="永久删除"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )
            )}
          </div>
        ) : (
          <button
            onClick={() => onCopyTalkTrack(policy)}
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 cursor-pointer"
          >
            <span>复制话术</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        )}

      </div>
    </div>
  );
};
