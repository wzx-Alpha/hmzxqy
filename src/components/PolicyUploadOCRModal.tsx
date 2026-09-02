import React, { useState } from 'react';
import { 
  X, 
  FileText, 
  Plus, 
  Trash2, 
  Car, 
  Lock, 
  Send, 
  Calendar, 
  CheckCircle2,
  AlertTriangle,
  Megaphone,
  Layers,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { BenefitPolicy, UserAccount, BenefitCategory, BenefitOrderType, BENEFIT_ORDER_TYPE_OPTIONS } from '../types';
import { VEHICLE_MODELS, HIMA_VEHICLE_SERIES } from '../data/mockData';

interface PolicyUploadOCRModalProps {
  currentUser: UserAccount;
  onClose: () => void;
  onPublishPolicies: (policies: Partial<BenefitPolicy>[]) => Promise<void>;
  initialPolicyToEdit?: BenefitPolicy | null;
}

export const PolicyUploadOCRModal: React.FC<PolicyUploadOCRModalProps> = ({
  currentUser,
  onClose,
  onPublishPolicies,
  initialPolicyToEdit,
}) => {
  // Policy Drafts State (Pure Manual Input)
  const [policyDrafts, setPolicyDrafts] = useState<Partial<BenefitPolicy>[]>(() => {
    if (initialPolicyToEdit) {
      return [{ ...initialPolicyToEdit }];
    }
    const today = new Date().toISOString().split('T')[0];
    return [
      {
        title: '',
        category: 'DIRECT_SUBSIDY',
        vehicleModels: ['全部车型'],
        orderTypes: ['NORMAL_ORDER'],
        value: '',
        content: '',
        scopeType: 'NATIONWIDE',
        targetRegions: ['全省通用'],
        eligibility: '政策有效期内大定锁单客户',
        startDate: today,
        endDate: '2026-12-31',
        isLongTerm: false,
        internalBriefing: '',
        precautions: '',
      },
    ];
  });

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Add next policy draft
  const handleAddDraft = () => {
    const today = new Date().toISOString().split('T')[0];
    setPolicyDrafts([
      ...policyDrafts,
      {
        title: '',
        category: 'DIRECT_SUBSIDY',
        vehicleModels: ['全部车型'],
        orderTypes: ['NORMAL_ORDER'],
        value: '',
        content: '',
        scopeType: 'NATIONWIDE',
        targetRegions: ['全省通用'],
        eligibility: '政策有效期内大定锁单客户',
        startDate: today,
        endDate: '2026-12-31',
        isLongTerm: false,
        internalBriefing: '',
        precautions: '',
      },
    ]);
  };

  // Remove a draft item
  const handleRemoveDraft = (index: number) => {
    if (policyDrafts.length <= 1) return;
    setPolicyDrafts(policyDrafts.filter((_, i) => i !== index));
  };

  // Update a field in a draft
  const handleUpdateDraft = (index: number, field: string, val: any) => {
    const updated = [...policyDrafts];
    updated[index] = { ...updated[index], [field]: val };
    setPolicyDrafts(updated);
    setFormError(null);
  };

  // Toggle vehicle model in draft
  const handleToggleModel = (index: number, model: string) => {
    const draft = policyDrafts[index];
    let models = [...(draft.vehicleModels || [])];

    if (model === '全部车型' || model === '全系通用 (跨品牌)') {
      models = [model];
    } else {
      models = models.filter(m => m !== '全部车型' && m !== '全系通用 (跨品牌)');
      if (models.includes(model)) {
        models = models.filter(m => m !== model);
        if (models.length === 0) models = ['全部车型'];
      } else {
        models.push(model);
      }
    }
    handleUpdateDraft(index, 'vehicleModels', models);
  };

  // Select all models of a specific Five-Realms series brand
  const handleSelectSeriesBrand = (index: number, brandModels: string[]) => {
    const draft = policyDrafts[index];
    let models = [...(draft.vehicleModels || [])].filter(
      m => m !== '全部车型' && m !== '全系通用 (跨品牌)'
    );

    const allSelected = brandModels.every(m => models.includes(m));
    if (allSelected) {
      // Unselect this brand
      models = models.filter(m => !brandModels.includes(m));
      if (models.length === 0) models = ['全部车型'];
    } else {
      // Select all of this brand
      brandModels.forEach(m => {
        if (!models.includes(m)) models.push(m);
      });
    }
    handleUpdateDraft(index, 'vehicleModels', models);
  };

  const handleToggleOrderType = (index: number, orderType: BenefitOrderType) => {
    const current = policyDrafts[index].orderTypes || ['NORMAL_ORDER'];
    const next = current.includes(orderType)
      ? current.filter((type) => type !== orderType)
      : [...current, orderType];
    handleUpdateDraft(index, 'orderTypes', next.length ? next : ['NORMAL_ORDER']);
  };

  // Submit and Publish
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Check required fields
    for (let i = 0; i < policyDrafts.length; i++) {
      const d = policyDrafts[i];
      if (!d.title || !d.title.trim()) {
        setFormError(`第 ${i + 1} 项政策未填写政策标题`);
        return;
      }
      if (!d.content || !d.content.trim()) {
        setFormError(`第 ${i + 1} 项政策未填写方案细则说明`);
        return;
      }
    }

    setIsSubmitting(true);
    setFormError(null);
    try {
      await onPublishPolicies(policyDrafts);
      onClose();
    } catch (err: any) {
      setFormError('发布失败，请检查网络或重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#12141A] border border-white/10 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-white/10 bg-[#0F1116] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>{initialPolicyToEdit ? '编辑销售政策' : '中台销售政策权益宣告发布'}</span>
                {!initialPolicyToEdit && (
                  <span className="text-[11px] px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                    手动录入 ({policyDrafts.length} 项)
                  </span>
                )}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                手动录入最新直接补贴与内部暗补政策方案，确认后全量同步至全省一线门店
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body / Form */}
        <form id="policy-manual-form" onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 animate-fadeIn">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {policyDrafts.map((draft, idx) => {
            const isDarkSubsidy = draft.category === 'DARK_SUBSIDY';

            return (
              <div
                key={idx}
                className={`p-5 rounded-2xl border transition-all space-y-4 relative ${
                  isDarkSubsidy
                    ? 'bg-[#181512] border-amber-500/30 shadow-lg shadow-amber-950/20'
                    : 'bg-[#16181F] border-white/10'
                }`}
              >
                {/* Draft Header */}
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                      <FileText className="w-4 h-4" />
                      政策条目 #{idx + 1}
                    </span>
                    {isDarkSubsidy ? (
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        内部暗补 · 严禁外宣
                      </span>
                    ) : (
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        直接补贴 · 公开宣传
                      </span>
                    )}
                  </div>

                  {policyDrafts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveDraft(idx)}
                      className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>删除此条</span>
                    </button>
                  )}
                </div>

                {/* Title & Category */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                  <div className="sm:col-span-2">
                    <label className="text-zinc-300 block mb-1.5 font-semibold">
                      政策标题 <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={draft.title || ''}
                      onChange={(e) => handleUpdateDraft(idx, 'title', e.target.value)}
                      placeholder="例如：问界 M9 全省限时豪华选配金与智驾高阶包直补"
                      className="w-full bg-[#0F1116] border border-white/10 rounded-xl p-2.5 text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 font-medium transition-colors"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-zinc-300 block mb-1.5 font-semibold">
                      补贴类型 <span className="text-rose-400">*</span>
                    </label>
                    <select
                      value={draft.category || 'DIRECT_SUBSIDY'}
                      onChange={(e) => handleUpdateDraft(idx, 'category', e.target.value as BenefitCategory)}
                      className="w-full bg-[#0F1116] border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-blue-500 font-medium transition-colors cursor-pointer"
                    >
                      <option value="DIRECT_SUBSIDY">直接补贴 (公开可宣传)</option>
                      <option value="DARK_SUBSIDY">内部暗补 (内部保密 · 审批执行)</option>
                    </select>
                  </div>
                </div>

                {/* Dark Subsidy Warning Badge */}
                {isDarkSubsidy && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                    <div className="leading-relaxed">
                      <strong>【内部暗补执行红线】</strong> 此政策方案属于内部审批特惠（如豪华置换暗补、底线特批等），一线门店仅可在关单临门一脚时申请使用，<strong>严禁在任何海报、朋友圈、社交媒体公开外宣</strong>。
                    </div>
                  </div>
                )}

                {/* Vehicle Models Multi-Select Matrix */}
                <div className="text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-zinc-300 font-semibold flex items-center gap-1.5">
                      <Car className="w-4 h-4 text-blue-400" />
                      <span>适用车型选择 (支持五界跨品牌多选)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleUpdateDraft(idx, 'vehicleModels', ['全部车型'])}
                      className="text-[11px] text-blue-400 hover:text-blue-300 underline cursor-pointer"
                    >
                      重置为全部车型
                    </button>
                  </div>

                  {/* Five Realms Brand Quick Selectors */}
                  <div className="flex flex-wrap gap-1.5 pb-1">
                    {HIMA_VEHICLE_SERIES.map((series) => {
                      const selectedCount = series.models.filter(m => (draft.vehicleModels || []).includes(m)).length;
                      const isAllBrandSelected = selectedCount === series.models.length;
                      return (
                        <button
                          key={series.brand}
                          type="button"
                          onClick={() => handleSelectSeriesBrand(idx, series.models)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                            isAllBrandSelected
                              ? 'bg-blue-600/30 text-blue-300 border border-blue-500/60'
                              : selectedCount > 0
                              ? 'bg-blue-900/20 text-blue-400 border border-blue-500/30'
                              : 'bg-white/5 text-zinc-400 hover:text-zinc-200 border border-white/5'
                          }`}
                          title={series.description}
                        >
                          <Layers className="w-3 h-3 text-blue-400" />
                          <span>{series.brand}</span>
                          <span className="text-[9px] opacity-70">
                            ({selectedCount}/{series.models.length})
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Individual Models Pills */}
                  <div className="flex flex-wrap gap-1.5 p-2.5 bg-[#0F1116] border border-white/10 rounded-xl max-h-32 overflow-y-auto">
                    {VEHICLE_MODELS.map((model) => {
                      const isSelected = draft.vehicleModels?.includes(model);
                      return (
                        <button
                          key={model}
                          type="button"
                          onClick={() => handleToggleModel(idx, model)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600 text-white font-bold shadow-sm'
                              : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          {model}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Order Type Tags */}
                <div className="text-xs space-y-2">
                  <label className="text-zinc-300 font-semibold flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-violet-400" />
                    <span>订单类型权益标签 <span className="text-rose-400">*</span></span>
                  </label>
                  <div className="flex flex-wrap gap-2 p-2.5 bg-[#0F1116] border border-white/10 rounded-xl">
                    {BENEFIT_ORDER_TYPE_OPTIONS.map((option) => {
                      const selected = (draft.orderTypes || ['NORMAL_ORDER']).includes(option.value);
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => handleToggleOrderType(idx, option.value)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                            selected ? 'bg-violet-600/25 text-violet-200 border-violet-400/60' : 'bg-white/5 text-zinc-400 border-white/10 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-zinc-500">可多选；同一车型的展车、现车与正常订单权益会在前台清晰区分。</p>
                </div>

                {/* Value & Eligibility */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <label className="text-zinc-300 block mb-1.5 font-semibold">权益金额 / 补贴标准</label>
                    <input
                      type="text"
                      value={draft.value || ''}
                      onChange={(e) => handleUpdateDraft(idx, 'value', e.target.value)}
                      placeholder="例如：最高 ¥70,000 / ¥15,000 置换金 / 1.99%低息"
                      className="w-full bg-[#0F1116] border border-white/10 rounded-xl p-2.5 text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 font-medium transition-colors"
                    />
                  </div>

                  <div>
                    <label className="text-zinc-300 block mb-1.5 font-semibold">适用客户与享受条件</label>
                    <input
                      type="text"
                      value={draft.eligibility || ''}
                      onChange={(e) => handleUpdateDraft(idx, 'eligibility', e.target.value)}
                      placeholder="例如：政策有效期内大定锁单客户 / BBA置换老车主"
                      className="w-full bg-[#0F1116] border border-white/10 rounded-xl p-2.5 text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 font-medium transition-colors"
                    />
                  </div>
                </div>

                {/* Content */}
                <div className="text-xs">
                  <label className="text-zinc-300 block mb-1.5 font-semibold">
                    方案完整细则说明 <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    value={draft.content || ''}
                    onChange={(e) => handleUpdateDraft(idx, 'content', e.target.value)}
                    placeholder="请详细录入权益条款、抵扣标准、配置要求、申报流程等..."
                    rows={3}
                    className="w-full bg-[#0F1116] border border-white/10 rounded-xl p-3 text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 leading-relaxed font-sans transition-colors"
                    required
                  />
                </div>

                {/* Validity Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <label className="text-zinc-300 block mb-1.5 font-semibold flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-400" />
                      开始生效日期
                    </label>
                    <input
                      type="date"
                      value={draft.startDate || ''}
                      onChange={(e) => handleUpdateDraft(idx, 'startDate', e.target.value)}
                      className="w-full bg-[#0F1116] border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-zinc-300 font-semibold flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-blue-400" />
                        截止结束日期
                      </label>
                      <label className="flex items-center gap-1.5 text-zinc-400 cursor-pointer text-[11px]">
                        <input
                          type="checkbox"
                          checked={!!draft.isLongTerm}
                          onChange={(e) => handleUpdateDraft(idx, 'isLongTerm', e.target.checked)}
                          className="rounded border-white/20 text-blue-600 focus:ring-0"
                        />
                        <span>长期有效</span>
                      </label>
                    </div>
                    <input
                      type="date"
                      value={draft.endDate || ''}
                      disabled={!!draft.isLongTerm}
                      onChange={(e) => handleUpdateDraft(idx, 'endDate', e.target.value)}
                      className={`w-full bg-[#0F1116] border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-blue-500 transition-colors ${
                        draft.isLongTerm ? 'opacity-40 cursor-not-allowed' : ''
                      }`}
                    />
                  </div>
                </div>

                {/* Sales Talk Track Recommendation */}
                <div className="text-xs">
                  <label className="text-blue-400 block mb-1.5 font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>一线销售顾问谈判话术指南 (门店可一键复制)</span>
                  </label>
                  <textarea
                    value={draft.internalBriefing || ''}
                    onChange={(e) => handleUpdateDraft(idx, 'internalBriefing', e.target.value)}
                    placeholder="输入针对客户犹豫点、竞品对比优势、关单切入点等销售沟通要点..."
                    rows={2}
                    className="w-full bg-[#0F1116] border border-blue-500/20 rounded-xl p-3 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500 leading-relaxed font-sans transition-colors"
                  />
                </div>

                {/* Compliance & Precautions */}
                <div className="text-xs">
                  <label className="text-amber-400 block mb-1.5 font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>合规红线与注意事项</span>
                  </label>
                  <input
                    type="text"
                    value={draft.precautions || ''}
                    onChange={(e) => handleUpdateDraft(idx, 'precautions', e.target.value)}
                    placeholder="合规风险防范要求，如凭证核销方式、暗补严禁外宣等..."
                    className="w-full bg-[#0F1116] border border-amber-500/20 rounded-xl p-2.5 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-amber-500 font-sans transition-colors"
                  />
                </div>

              </div>
            );
          })}

          {/* Add Another Policy Button (For batch creation) */}
          {!initialPolicyToEdit && (
            <button
              type="button"
              onClick={handleAddDraft}
              className="w-full py-3 rounded-2xl border border-dashed border-white/20 hover:border-blue-500/50 bg-white/5 hover:bg-white/10 text-zinc-200 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 text-blue-400" />
              <span>继续添加下一条政策权益 (当前共 {policyDrafts.length} 项)</span>
            </button>
          )}

        </form>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-white/10 bg-[#0F1116] flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            取消
          </button>

          <button
            type="submit"
            form="policy-manual-form"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{isSubmitting ? '正在发布...' : initialPolicyToEdit ? '保存修改并全网同步' : `正式宣告发布 (${policyDrafts.length} 条政策)`}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
