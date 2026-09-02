/**
 * Types and Interfaces for 鸿蒙智行销售权益宣告与答疑平台
 * 极简双级体系：
 * 1. 门店查阅端 (STORE): 只能阅读政策权益、查看销售话术、提交疑问与执行反馈、查阅中台公开答疑
 * 2. 中台管理端 (ADMIN): 负责政策权益宣告发布(支持截图AI拆分/直接录入)、政策下架/编辑、公共答疑回复
 * 通用账户设计：无需细分到具体个人和门店，方便全员快速使用
 */

export type UserRole = 'ADMIN' | 'STORE';

export interface UserAccount {
  id: string;
  role: UserRole;
  name: string;
  roleTitle: string;
  description: string;
  avatar: string;
  department: string;
  password?: string;
}

export type BenefitCategory = 'DIRECT_SUBSIDY' | 'DARK_SUBSIDY';

/** 权益适用的车辆订单来源；一条权益可同时适用于多个订单类型。 */
export type BenefitOrderType = 'DISPLAY_VEHICLE' | 'IN_STOCK' | 'NORMAL_ORDER';

export const BENEFIT_ORDER_TYPE_OPTIONS: { value: BenefitOrderType; label: string }[] = [
  { value: 'DISPLAY_VEHICLE', label: '展车权益' },
  { value: 'IN_STOCK', label: '现车权益' },
  { value: 'NORMAL_ORDER', label: '正常订单权益' },
];

export type PolicyStatus = 'ACTIVE' | 'EXPIRED' | 'TAKEN_DOWN';

export type ScopeType = 'NATIONWIDE' | 'REGION' | 'STORE';

export interface PolicyVersionRecord {
  id?: string;
  version: number;
  versionStr: string;
  title: string;
  category: BenefitCategory;
  vehicleModels: string[];
  orderTypes: BenefitOrderType[];
  content: string;
  value: string;
  scopeType: ScopeType;
  targetRegions: string[];
  startDate: string;
  endDate: string;
  precautions: string;
  internalBriefing: string;
  updatedBy: string;
  updatedAt: string;
  timestamp?: string;
  operatorName?: string;
  operatorRole?: UserRole;
  changeLog?: string;
  snapshot?: Partial<BenefitPolicy>;
  changeSummary?: string;
}

export interface BenefitPolicy {
  id: string;
  policyCode: string;
  title: string;
  category: BenefitCategory;
  vehicleModels: string[];
  orderTypes: BenefitOrderType[];
  content: string;
  value: string;
  scopeType: ScopeType;
  targetRegions: string[];
  targetStores?: string[];
  eligibility: string;
  startDate: string;
  endDate: string;
  isLongTerm?: boolean;
  status: PolicyStatus;
  originalImage?: string;
  originalImageName?: string;
  precautions: string;
  internalBriefing: string;
  
  creatorName: string;
  creatorRole: UserRole;
  createdAt: string;
  updatedAt: string;
  
  takeDownReason?: string;
  takeDownTime?: string;
  takeDownUserName?: string;
  
  version?: number;
  versionHistory?: PolicyVersionRecord[];
  readCount?: number;
}

// 门店问题反馈与中台公共回答
export interface PolicyFeedback {
  id: string;
  policyId?: string;
  policyTitle?: string;
  vehicleModel?: string;
  question: string;
  category: 'POLICY_DOUBT' | 'SPECIAL_CASE' | 'SALES_DISPUTE' | 'OTHER';
  submitterRole: 'STORE' | 'ADMIN';
  submitterName: string;
  submitterTag?: string; // e.g. "石家庄门店", "保定交付中心", "一线销售反馈"
  createdAt: string;
  
  status: 'PENDING' | 'ANSWERED';
  /** 管理员整理后的公开问题标题；门店端不展示原始提问。 */
  publicQuestion?: string;
  officialAnswer?: string;
  answeredBy?: string;
  answeredAt?: string;
  isPinned?: boolean; // 是否置顶为全员常见答疑
}

export interface ExtractedBenefitDraft {
  id: string;
  title: string;
  category: BenefitCategory;
  vehicleModels: string[];
  orderTypes: BenefitOrderType[];
  content: string;
  value: string;
  scopeType: ScopeType;
  targetRegions: string[];
  targetStores: string[];
  eligibility: string;
  startDate: string;
  endDate: string;
  isLongTerm: boolean;
  precautions: string;
  internalBriefing: string;
  confidenceScore: number;
  flaggedFields: string[];
}
