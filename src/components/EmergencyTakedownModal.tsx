import React, { useState } from 'react';
import { 
  X, 
  AlertTriangle, 
  Ban, 
  Lock, 
  ShieldAlert, 
  CheckCircle2 
} from 'lucide-react';
import { BenefitPolicy, UserAccount } from '../types';

interface EmergencyTakedownModalProps {
  policy: BenefitPolicy | null;
  currentUser: UserAccount;
  onClose: () => void;
  onConfirmTakedown: (policyId: string, reason: string) => void;
}

export const EmergencyTakedownModal: React.FC<EmergencyTakedownModalProps> = ({
  policy,
  currentUser,
  onClose,
  onConfirmTakedown,
}) => {
  const [reason, setReason] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('');

  if (!policy) return null;

  const TAKEDOWN_PRESETS = [
    '总部营销战役政策紧急调整，本阶段权益即刻终止，由新版方案替代。',
    '权益预算额度已达上限，按大区指令即刻下架停止对外承诺。',
    '政策口径有歧义或存在合规风险，需紧急停发并重新核对口径。',
    '车型款型配置权益调整，旧款型权益停止生效。',
  ];

  const handleConfirm = () => {
    const finalReason = reason.trim() || selectedPreset;
    if (!finalReason) return;
    onConfirmTakedown(policy.id, finalReason);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
      <div className="bg-[#16181D] rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-red-500/30 space-y-4 animate-fadeIn text-zinc-300">
        
        <div className="flex items-center justify-between pb-3 border-b border-white/5">
          <h3 className="text-base font-semibold text-red-400 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-400" />
            一级权限 · 紧急下架已发布权益
          </h3>
          <button onClick={onClose} className="text-zinc-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 bg-red-500/10 rounded-xl border border-red-500/20 text-xs text-red-200 space-y-1">
          <div className="font-semibold flex items-center gap-1 text-red-300">
            <Ban className="w-4 h-4 text-red-400" />
            即将下架政策：{policy.title} ({policy.policyCode})
          </div>
          <p className="text-[11px] text-red-300/80 leading-relaxed">
            下架后，该政策将立即从全网及门店销售顾问界面撤除，状态变更为【已下架】，保留全链路追溯日志。
          </p>
        </div>

        {/* Presets */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-300 block">选择常见下架原因：</label>
          <div className="space-y-1">
            {TAKEDOWN_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedPreset(preset);
                  setReason(preset);
                }}
                className="w-full text-left p-2 rounded-lg bg-white/[0.03] hover:bg-red-500/10 hover:text-red-300 border border-white/5 hover:border-red-500/30 text-xs text-zinc-300 transition-colors cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Custom input */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-zinc-300 block">下架原因详情 * (必填)</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="w-full text-xs p-2.5 rounded-lg bg-black/40 border border-white/10 text-zinc-200 focus:outline-none focus:border-red-500 placeholder-zinc-600 leading-relaxed"
            placeholder="详细说明下架背景、指示部门及后续承接方案..."
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-[11px] text-zinc-500">
            操作人: <strong className="text-zinc-300">{currentUser.name}</strong> ({currentUser.roleTitle})
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/5 text-zinc-300 hover:bg-white/10 border border-white/10 cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              disabled={!reason.trim() && !selectedPreset}
              onClick={handleConfirm}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-500 text-white shadow-sm disabled:opacity-50 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Ban className="w-4 h-4" />
              确认即刻紧急下架
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
