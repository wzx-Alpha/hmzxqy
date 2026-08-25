import React, { useState } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  MessageSquare, 
  Sparkles, 
  Lock, 
  AlertTriangle,
  Car
} from 'lucide-react';
import { BenefitPolicy } from '../types';

interface TalkTrackModalProps {
  policy: BenefitPolicy | null;
  onClose: () => void;
}

export const TalkTrackModal: React.FC<TalkTrackModalProps> = ({
  policy,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!policy) return null;

  const isDarkSubsidy = policy.category === 'DARK_SUBSIDY';

  const scriptText = isDarkSubsidy 
    ? `【鸿蒙智行内部暗补审批口径 · 严禁对外直接承诺】\n` +
      `车型：${policy.vehicleModels.join('、')}\n` +
      `特批价值：${policy.value}\n` +
      `适用条件：${policy.eligibility}\n` +
      `内部指导要点：${policy.internalBriefing || '用于高意向竞品对比逼单，需向店总发起OA特批后方可生效。'}\n` +
      `合规红线：${policy.precautions || '严禁向客户直接承诺或发送截图，违者追究合规责任。'}`
    : `【鸿蒙智行销售权益沟通口径】\n` +
      `车型：${policy.vehicleModels.join('、')}\n` +
      `权益名称：${policy.title}\n` +
      `权益价值：${policy.value}\n` +
      `有效日期：${policy.startDate} 至 ${policy.isLongTerm ? '长期有效' : policy.endDate}\n` +
      `客户话术推荐：${policy.internalBriefing || '现在订购享限时官方权益礼包，可直接抵扣车款/选配，性价比极高！'}\n` +
      `说明：${policy.content}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(scriptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
      <div className="bg-[#16181D] rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-white/10 space-y-4 animate-fadeIn text-zinc-300">
        
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-xl ${isDarkSubsidy ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'}`}>
              {isDarkSubsidy ? <Lock className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                {isDarkSubsidy ? '内部特批与执行口径' : '标准销售宣导话术'}
              </h3>
              <p className="text-[11px] text-zinc-400">{policy.title}</p>
            </div>
          </div>

          <button onClick={onClose} className="text-zinc-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {isDarkSubsidy && (
          <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-xs text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>【保密口径】暗补信息仅供内部谈判掌握，不可直接复制发送给客户。</span>
          </div>
        )}

        <div className="p-4 bg-[#0A0B0D] border border-white/5 rounded-xl text-xs text-zinc-200 font-mono whitespace-pre-wrap leading-relaxed max-h-[300px] overflow-y-auto select-all">
          {scriptText}
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-[11px] text-zinc-500">
            支持一键复制到剪贴板
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/5 text-zinc-300 hover:bg-white/10 border border-white/10 cursor-pointer"
            >
              关闭
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold text-white shadow-sm flex items-center gap-1.5 transition-all cursor-pointer ${
                copied ? 'bg-emerald-600' : 'bg-blue-600 hover:bg-blue-500'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  已复制到剪贴板
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  一键复制话术
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
