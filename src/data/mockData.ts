import { UserAccount, BenefitPolicy, PolicyFeedback } from '../types';

export const VEHICLE_MODELS = [
  '全部车型',
  // 1. 问界 AITO 家族 (赛力斯)
  '问界 M9',
  '问界 M8',
  '问界新 M7',
  '问界 M6',
  '问界新 M5',
  // 2. 智界 LUXEED 家族 (奇瑞)
  '智界 R7',
  '智界 RX',
  '智界 S7',
  '智界 V9',
  // 3. 享界 STELATO 家族 (北汽)
  '享界 S9',
  '享界 S9T',
  '享界 G9',
  '享界 V8',
  // 4. 尊界 MAEXTRO 家族 (江淮)
  '尊界 S800',
  '尊界 V800',
  '尊界 V680',
  // 5. 尚界 家族 (上汽)
  '尚界 Z7',
  '尚界 Z7T',
  '尚界 H5',
  // 通用类别
  '全系通用 (跨品牌)',
];

/**
 * 鸿蒙智行“五界”在售全矩阵车型体系定义
 */
export const HIMA_VEHICLE_SERIES = [
  {
    brand: '问界 AITO',
    cooperation: '华为 × 赛力斯',
    description: '全景智慧旗舰豪华 SUV 家族',
    models: ['问界 M9', '问界 M8', '问界新 M7', '问界 M6', '问界新 M5'],
  },
  {
    brand: '智界 LUXEED',
    cooperation: '华为 × 奇瑞',
    description: '高能智慧轿跑、轿跑 SUV 与旗舰 MPV',
    models: ['智界 R7', '智界 RX', '智界 S7', '智界 V9'],
  },
  {
    brand: '享界 STELATO',
    cooperation: '华为 × 北汽',
    description: '全景智慧旗舰轿车、猎装旅行、硬派 SUV 与智慧 MPV',
    models: ['享界 S9', '享界 S9T', '享界 G9', '享界 V8'],
  },
  {
    brand: '尊界 MAEXTRO',
    cooperation: '华为 × 江淮',
    description: '时代旗舰级百万超豪华轿车与超豪华 MPV 家族',
    models: ['尊界 S800', '尊界 V800', '尊界 V680'],
  },
  {
    brand: '尚界',
    cooperation: '华为 × 上汽',
    description: '主流消费级智驾轿跑、猎装与精品 SUV',
    models: ['尚界 Z7', '尚界 Z7T', '尚界 H5'],
  },
];

/**
 * 极简双级通用账号
 * 1. 中台管理端 (宣发政策 / 公共答疑)
 * 2. 门店查阅端 (查阅政策 / 反馈问题)
 */
export const UNIVERSAL_USERS: UserAccount[] = [
  {
    id: 'account_admin',
    role: 'ADMIN',
    name: '中台宣发管理组',
    roleTitle: '中台管理端 (政策宣发 / 答疑)',
    description: '负责销售政策与暗补权益发布、手动录入、政策下架与公共问题统一答疑',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    department: '鸿蒙智行营销管理中台',
    password: 'hmzxdmdm',
  },
  {
    id: 'account_store',
    role: 'STORE',
    name: '一线门店团队',
    roleTitle: '门店查阅端 (政策查阅 / 反馈)',
    description: '一线销售顾问、交付专员与店长通用，支持政策速查、话术复制与疑难问题反馈',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80',
    department: '鸿蒙智行一线体验中心/交付团队',
    password: 'hmzx2026',
  },
];

export const MOCK_USERS = UNIVERSAL_USERS;

// Default initial policies (Cleared - Start with 0 mock data)
export const INITIAL_POLICIES: BenefitPolicy[] = [];

// Initial Questions & Answers (Cleared - Start with 0 mock data)
export const INITIAL_FEEDBACK: PolicyFeedback[] = [];

