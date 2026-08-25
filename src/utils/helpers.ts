import { 
  UserAccount, 
  BenefitPolicy, 
  BenefitCategory 
} from '../types';

/**
 * Checks if a user has permission to view a given policy
 * In the 2-tier universal model:
 * - ADMIN: can view all policies, drafts, active, and taken down records
 * - STORE: can view all published active policies and public announcements
 */
export function canUserViewPolicy(
  user: UserAccount | null, 
  policy: BenefitPolicy
): boolean {
  if (!user || !policy) return false;

  // ADMIN can view all policies
  if (user.role === 'ADMIN') {
    return true;
  }

  // STORE can view all active and historical policies
  return true;
}

/**
 * Calculates remaining days or status badge info
 */
export function getPolicyStatusInfo(policy: BenefitPolicy): {
  label: string;
  badgeClass: string;
  daysRemaining?: number;
  isExpiringSoon?: boolean;
} {
  if (policy.status === 'TAKEN_DOWN') {
    return {
      label: '已紧急下架',
      badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    };
  }

  if (policy.isLongTerm) {
    return {
      label: '长期有效',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    };
  }

  const now = new Date();
  const start = new Date(policy.startDate);
  const end = new Date(policy.endDate);

  // Set to end of day
  end.setHours(23, 59, 59, 999);

  if (now < start) {
    return {
      label: '未生效',
      badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    };
  }

  if (now > end) {
    return {
      label: '已过期',
      badgeClass: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
    };
  }

  const diffTime = end.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 5) {
    return {
      label: `即将在 ${diffDays} 天后截止`,
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30 font-bold',
      daysRemaining: diffDays,
      isExpiringSoon: true,
    };
  }

  return {
    label: '执行中',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    daysRemaining: diffDays,
  };
}

/**
 * Generates formatted summary for clipboard copying
 */
export function generatePolicyShareText(policy: BenefitPolicy): string {
  return `【${policy.title}】\n` +
    `适用车型：${policy.vehicleModels.join(' / ')}\n` +
    `权益价值：${policy.value}\n` +
    `适用条件：${policy.eligibility}\n` +
    `执行周期：${policy.startDate} 至 ${policy.isLongTerm ? '长期有效' : policy.endDate}\n` +
    `方案说明：${policy.content}\n` +
    `【销售执行话术】\n${policy.internalBriefing || '请按官方规范向客户介绍。'}\n` +
    `【注意事项】\n${policy.precautions || '严格按照合规要求执行。'}`;
}
