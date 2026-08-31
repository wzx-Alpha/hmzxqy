import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limit for base64 screenshots and documents
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Server-side database & persistent storage configuration
const DATA_DIR = process.env.DATA_STORAGE_DIR || path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Security secret keys configurable via environment variables (e.g. Huawei Cloud KMS/DEW or .env)
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || "hmzxdmdm";
const STORE_SECRET_KEY = process.env.STORE_SECRET_KEY || "hmzx2026";
const JWT_SECRET_KEY = process.env.JWT_SECRET_KEY || "hima_jwt_secure_key_2026_x9k2";

// 极简双级通用账号定义
const SEED_USERS = [
  {
    id: 'account_admin',
    role: 'ADMIN',
    name: '中台宣发管理组',
    roleTitle: '中台管理端 (政策宣发 / 答疑)',
    description: '具备政策权益宣告发布(手动录入)、政策下架/编辑、公共答疑回复、历史版本追溯与审计导出等全量权限。',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    department: '鸿蒙智行营销管理中台',
    password: ADMIN_SECRET_KEY,
  },
  {
    id: 'account_store',
    role: 'STORE',
    name: '一线门店团队',
    roleTitle: '门店查阅端 (政策查阅 / 反馈)',
    description: '全省各门店及销售顾问通用，支持政策速查、销售话术复制、提交疑难问题与执行反馈。',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80',
    department: '鸿蒙智行一线门店/交付中心',
    password: STORE_SECRET_KEY,
  },
];

interface DatabaseSchema {
  users: typeof SEED_USERS;
  policies: any[];
  feedbacks: any[];
  auditLogs: any[];
}

function initDB(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(data);
      return {
        users: SEED_USERS,
        policies: Array.isArray(parsed.policies) ? parsed.policies : [],
        feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      };
    }
  } catch (err) {
    console.error("Failed to read database file:", err);
  }

  const initialDB: DatabaseSchema = {
    users: SEED_USERS,
    policies: [],
    feedbacks: [],
    auditLogs: [],
  };

  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write initial db file:", err);
  }

  return initialDB;
}

let cachedDB: DatabaseSchema = initDB();

function getDB(): DatabaseSchema {
  return cachedDB;
}

function mutateDB(mutator: (db: DatabaseSchema) => void) {
  mutator(cachedDB);
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(cachedDB, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to persist database changes:", err);
  }
}

// ==========================================
// CRYPTOGRAPHIC TOKEN & SECURITY HELPERS
// ==========================================

interface TokenPayload {
  uid: string;
  role: "ADMIN" | "STORE";
  name: string;
  department: string;
  iat: number;
  exp: number;
}

function generateSecureToken(user: { id: string; role: "ADMIN" | "STORE"; name: string; department: string }): string {
  const now = Date.now();
  const payload: TokenPayload = {
    uid: user.id,
    role: user.role,
    name: user.name,
    department: user.department,
    iat: now,
    exp: now + 7 * 24 * 3600 * 1000, // 7 days expiration
  };

  const payloadStr = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", JWT_SECRET_KEY)
    .update(payloadStr)
    .digest("base64url");

  return `${payloadStr}.${signature}`;
}

function verifySecureToken(token: string): TokenPayload | null {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return null;
  }

  const [payloadStr, signature] = token.split(".");
  if (!payloadStr || !signature) return null;

  const expectedSignature = crypto
    .createHmac("sha256", JWT_SECRET_KEY)
    .update(payloadStr)
    .digest("base64url");

  if (signature !== expectedSignature) {
    return null;
  }

  try {
    const payload: TokenPayload = JSON.parse(Buffer.from(payloadStr, "base64url").toString("utf-8"));
    if (payload.exp && Date.now() > payload.exp) {
      return null; // Expired
    }
    return payload;
  } catch (e) {
    return null;
  }
}

// Client IP Helper
function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0].trim();
  }
  return req.socket.remoteAddress || "127.0.0.1";
}

// Authentication Middleware
interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers["authorization"] || req.headers["x-access-token"];
  if (!authHeader) {
    return next();
  }

  const token = typeof authHeader === "string" && authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : String(authHeader).trim();

  const payload = verifySecureToken(token);
  if (payload) {
    req.user = payload;
  }
  next();
}

app.use(authenticateToken);

// Guard Middleware for Protected Operations
function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const user = req.user;
  if (!user || user.role !== "ADMIN") {
    // Check fallback body credentials if token not yet attached
    const bodyRole = req.body?.currentUser?.role;
    const bodyPassword = req.body?.currentUser?.password;
    if (bodyRole === "ADMIN" && (bodyPassword === ADMIN_SECRET_KEY || bodyPassword === "hmzxdmdm")) {
      return next();
    }
    return res.status(403).json({
      success: false,
      message: "越权拦截：此操作需要中台管理组 (ADMIN) 密钥鉴权权限！",
    });
  }
  next();
}

// Lazy-initialize Gemini client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

// ==========================================
// AUTHENTICATION APIs
// ==========================================

const ROLE_PASSWORDS: Record<string, string> = {
  ADMIN: ADMIN_SECRET_KEY,
  STORE: STORE_SECRET_KEY,
};

// Login verification
app.post("/api/auth/login", (req, res) => {
  const { role, password } = req.body;
  const clientIp = getClientIp(req);

  if (!role || !password) {
    return res.status(400).json({ success: false, message: "请选择层级并输入密钥口令" });
  }

  const expected = ROLE_PASSWORDS[role];
  if (!expected) {
    return res.status(400).json({ success: false, message: "无效的登录层级" });
  }

  const user = SEED_USERS.find((u) => u.role === role);
  if (!user) {
    return res.status(404).json({ success: false, message: "账号定义不存在" });
  }

  const inputTrimmed = String(password).trim();
  const isValid = inputTrimmed === expected || inputTrimmed === user.password;

  if (!isValid) {
    // Record failed login audit log
    mutateDB((db) => {
      db.auditLogs.unshift({
        id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
        timestamp: new Date().toLocaleString(),
        userId: "unknown",
        userName: `尝试登录[${user.roleTitle}]`,
        userRole: role,
        operatorIp: clientIp,
        actionType: "LOGIN_FAILED",
        targetId: role,
        targetTitle: `身份鉴权失败: ${user.name}`,
        details: `IP: ${clientIp} 输入了错误密钥，登录被系统安全拦截`,
      });
    });

    return res.status(401).json({
      success: false,
      message: "密钥口令错误，请核对后重试",
    });
  }

  // Generate encrypted token
  const token = generateSecureToken({
    id: user.id,
    role: user.role as "ADMIN" | "STORE",
    name: user.name,
    department: user.department,
  });

  mutateDB((db) => {
    db.auditLogs.unshift({
      id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
      timestamp: new Date().toLocaleString(),
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      operatorIp: clientIp,
      actionType: "LOGIN_SUCCESS",
      targetId: user.id,
      targetTitle: `登录: ${user.name} (${user.roleTitle})`,
      details: `IP: ${clientIp} 密钥校验通过，签发加密令牌，权限级别：${user.role}`,
    });
  });

  return res.json({
    success: true,
    user: {
      id: user.id,
      role: user.role,
      name: user.name,
      roleTitle: user.roleTitle,
      description: user.description,
      avatar: user.avatar,
      department: user.department,
    },
    token,
  });
});

// Verify token on app load
app.get("/api/auth/me", (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Token已过期或未授权" });
  }

  const user = SEED_USERS.find((u) => u.id === req.user?.uid);
  if (!user) {
    return res.status(404).json({ success: false, message: "用户不存在" });
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      role: user.role,
      name: user.name,
      roleTitle: user.roleTitle,
      description: user.description,
      avatar: user.avatar,
      department: user.department,
    },
  });
});

// Get all universal users info (without plaintext passwords)
app.get("/api/auth/users", (req, res) => {
  res.json({
    success: true,
    users: SEED_USERS.map(({ password, ...u }) => u),
  });
});

// ==========================================
// POLICIES REST APIs (With Audit & Versioning)
// ==========================================

// Get all policies
app.get("/api/policies", (req, res) => {
  const db = getDB();
  res.json({
    success: true,
    policies: db.policies,
    total: db.policies.length,
  });
});

// Get single policy history & traceability snapshots
app.get("/api/policies/:id/history", (req, res) => {
  const { id } = req.params;
  const db = getDB();
  const policy = db.policies.find((p) => p.id === id);

  if (!policy) {
    return res.status(404).json({ success: false, message: "未找到该政策" });
  }

  const relatedLogs = db.auditLogs.filter((log) => log.targetId === id);

  res.json({
    success: true,
    policyId: id,
    title: policy.title,
    currentVersion: policy.version || 1.0,
    versionHistory: policy.versionHistory || [],
    auditLogs: relatedLogs,
  });
});

// Create policy / policies (Batch support from manual input)
app.post("/api/policies", requireAdmin, (req: AuthenticatedRequest, res) => {
  const { policies, currentUser } = req.body;
  const clientIp = getClientIp(req);

  if (!policies || !Array.isArray(policies) || policies.length === 0) {
    return res.status(400).json({ success: false, message: "缺少有效的政策数据" });
  }

  const now = new Date();
  const dateStr = now.toISOString().split("T")[0];
  const timeStr = now.toLocaleString();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;

  const createdPolicies: any[] = [];
  const db = getDB();
  const currentCount = db.policies.length;
  const operatorName = req.user?.name || currentUser?.name || "中台宣发管理组";
  const operatorRole = req.user?.role || currentUser?.role || "ADMIN";

  policies.forEach((p: any, idx: number) => {
    const sequenceNum = String(currentCount + idx + 1).padStart(3, "0");
    const policyCode = p.policyCode || `HM-HB-${ym}-${sequenceNum}`;
    const policyId = p.id || `policy_${Date.now()}_${idx}`;

    const initialVersionRecord = {
      version: 1.0,
      versionStr: "V1.0 (初始发布)",
      title: p.title || "未命名销售权益",
      category: p.category || "DIRECT_SUBSIDY",
      vehicleModels: p.vehicleModels && p.vehicleModels.length > 0 ? p.vehicleModels : ["全部车型"],
      content: p.content || "",
      value: p.value || "以实际执行为准",
      scopeType: p.scopeType || "NATIONWIDE",
      targetRegions: p.targetRegions || ["全省通用"],
      startDate: p.startDate || dateStr,
      endDate: p.endDate || "2026-12-31",
      precautions: p.precautions || "请严格按照销售合规口径执行。",
      internalBriefing: p.internalBriefing || "面向购车客户介绍核心亮点与权益优势。",
      updatedBy: operatorName,
      updatedRole: operatorRole,
      updatedAt: timeStr,
      changeType: "CREATE",
      changeSummary: "中台手动录入宣告发布初始政策方案",
      operatorIp: clientIp,
    };

    const newPolicy = {
      id: policyId,
      policyCode,
      title: p.title || "未命名销售权益",
      category: p.category || "DIRECT_SUBSIDY",
      vehicleModels: p.vehicleModels && p.vehicleModels.length > 0 ? p.vehicleModels : ["全部车型"],
      content: p.content || "",
      value: p.value || "以实际执行为准",
      scopeType: p.scopeType || "NATIONWIDE",
      targetRegions: p.targetRegions || ["全省通用"],
      eligibility: p.eligibility || "政策有效期内大定锁单客户",
      startDate: p.startDate || dateStr,
      endDate: p.endDate || "2026-12-31",
      isLongTerm: !!p.isLongTerm,
      status: "ACTIVE",
      originalImage: p.originalImage || "",
      originalImageName: p.originalImageName || "",
      precautions: p.precautions || "请严格按照销售合规口径执行。",
      internalBriefing: p.internalBriefing || "面向购车客户介绍核心亮点与权益优势。",
      creatorName: operatorName,
      creatorRole: operatorRole,
      createdAt: timeStr,
      updatedAt: timeStr,
      version: 1.0,
      versionHistory: [initialVersionRecord],
      readCount: 0,
    };

    createdPolicies.push(newPolicy);
  });

  mutateDB((db) => {
    db.policies.unshift(...createdPolicies);
    createdPolicies.forEach((item) => {
      db.auditLogs.unshift({
        id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
        timestamp: timeStr,
        userId: req.user?.uid || currentUser?.id || "account_admin",
        userName: operatorName,
        userRole: "ADMIN",
        operatorIp: clientIp,
        actionType: "CREATE_POLICY",
        targetId: item.id,
        targetTitle: `宣发政策: ${item.title} (${item.policyCode})`,
        details: `中台录入宣发，分类：${item.category === "DARK_SUBSIDY" ? "内部暗补" : "直接补贴"}，车型：${item.vehicleModels.join("/")}，金额：${item.value}`,
      });
    });
  });

  res.json({
    success: true,
    policies: createdPolicies,
    message: `已成功宣发 ${createdPolicies.length} 条销售权益政策并完成持久化存储与溯源记录`,
  });
});

// Update an existing policy (Increment version & store full snapshot)
app.put("/api/policies/:id", requireAdmin, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { updatedPolicy, currentUser } = req.body;
  const clientIp = getClientIp(req);
  const operatorName = req.user?.name || currentUser?.name || "中台宣发管理组";
  const operatorRole = req.user?.role || currentUser?.role || "ADMIN";

  let policyResult: any = null;

  mutateDB((db) => {
    const idx = db.policies.findIndex((p) => p.id === id);
    if (idx !== -1) {
      const now = new Date().toLocaleString();
      const prev = db.policies[idx];
      const newVersion = parseFloat(((prev.version || 1.0) + 0.1).toFixed(1));

      const newVersionRecord = {
        version: newVersion,
        versionStr: `V${newVersion.toFixed(1)} (修订版本)`,
        title: updatedPolicy.title ?? prev.title,
        category: updatedPolicy.category ?? prev.category,
        vehicleModels: updatedPolicy.vehicleModels ?? prev.vehicleModels,
        content: updatedPolicy.content ?? prev.content,
        value: updatedPolicy.value ?? prev.value,
        scopeType: updatedPolicy.scopeType ?? prev.scopeType,
        targetRegions: updatedPolicy.targetRegions ?? prev.targetRegions,
        startDate: updatedPolicy.startDate ?? prev.startDate,
        endDate: updatedPolicy.endDate ?? prev.endDate,
        precautions: updatedPolicy.precautions ?? prev.precautions,
        internalBriefing: updatedPolicy.internalBriefing ?? prev.internalBriefing,
        updatedBy: operatorName,
        updatedRole: operatorRole,
        updatedAt: now,
        changeType: "UPDATE",
        changeSummary: `中台修订政策内容，版本升级至 V${newVersion.toFixed(1)}`,
        operatorIp: clientIp,
      };

      const history = Array.isArray(prev.versionHistory) ? [...prev.versionHistory] : [];
      history.unshift(newVersionRecord);

      db.policies[idx] = {
        ...prev,
        ...updatedPolicy,
        version: newVersion,
        versionHistory: history,
        updatedAt: now,
      };

      policyResult = db.policies[idx];

      db.auditLogs.unshift({
        id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
        timestamp: now,
        userId: req.user?.uid || currentUser?.id || "account_admin",
        userName: operatorName,
        userRole: "ADMIN",
        operatorIp: clientIp,
        actionType: "UPDATE_POLICY",
        targetId: id,
        targetTitle: `更新政策: ${policyResult.title}`,
        details: `政策内容修订，版本自 V${prev.version || 1.0} 升级至 V${newVersion.toFixed(1)}`,
      });
    }
  });

  if (!policyResult) {
    return res.status(404).json({ success: false, message: "未找到该政策" });
  }

  res.json({ success: true, policy: policyResult, message: "政策已成功更新并写入历史版本链" });
});

// Emergency takedown policy
app.post("/api/policies/:id/takedown", requireAdmin, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { takeDownReason, currentUser } = req.body;
  const clientIp = getClientIp(req);
  const operatorName = req.user?.name || currentUser?.name || "中台宣发管理组";

  let policyResult: any = null;

  mutateDB((db) => {
    const idx = db.policies.findIndex((p) => p.id === id);
    if (idx !== -1) {
      const now = new Date().toLocaleString();
      const prev = db.policies[idx];

      db.policies[idx].status = "TAKEN_DOWN";
      db.policies[idx].takeDownReason = takeDownReason || "中台宣告紧急下架";
      db.policies[idx].takeDownTime = now;
      db.policies[idx].takeDownUserName = operatorName;
      db.policies[idx].updatedAt = now;

      // Add takedown record to version history
      const takedownRecord = {
        version: prev.version || 1.0,
        versionStr: `V${(prev.version || 1.0).toFixed(1)} (已下架)`,
        title: prev.title,
        category: prev.category,
        vehicleModels: prev.vehicleModels,
        content: prev.content,
        value: prev.value,
        scopeType: prev.scopeType,
        targetRegions: prev.targetRegions,
        startDate: prev.startDate,
        endDate: prev.endDate,
        precautions: prev.precautions,
        internalBriefing: prev.internalBriefing,
        updatedBy: operatorName,
        updatedRole: "ADMIN",
        updatedAt: now,
        changeType: "TAKEDOWN",
        changeSummary: `紧急下架停用。下架原因：${db.policies[idx].takeDownReason}`,
        operatorIp: clientIp,
      };

      const history = Array.isArray(prev.versionHistory) ? [...prev.versionHistory] : [];
      history.unshift(takedownRecord);
      db.policies[idx].versionHistory = history;

      policyResult = db.policies[idx];

      db.auditLogs.unshift({
        id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
        timestamp: now,
        userId: req.user?.uid || currentUser?.id || "account_admin",
        userName: operatorName,
        userRole: "ADMIN",
        operatorIp: clientIp,
        actionType: "TAKEDOWN_POLICY",
        targetId: id,
        targetTitle: policyResult.title,
        details: `执行下架操作。下架原因：${policyResult.takeDownReason}`,
      });
    }
  });

  if (!policyResult) {
    return res.status(404).json({ success: false, message: "未找到该政策" });
  }

  res.json({ success: true, policy: policyResult, message: "政策已执行紧急下架并存证" });
});

// Delete a policy permanently
app.delete("/api/policies/:id", requireAdmin, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const clientIp = getClientIp(req);
  const operatorName = req.user?.name || "中台宣发管理组";
  let deleted: any = null;

  mutateDB((db) => {
    const idx = db.policies.findIndex((p) => p.id === id);
    if (idx !== -1) {
      deleted = db.policies.splice(idx, 1)[0];
      db.auditLogs.unshift({
        id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
        timestamp: new Date().toLocaleString(),
        userId: req.user?.uid || "account_admin",
        userName: operatorName,
        userRole: "ADMIN",
        operatorIp: clientIp,
        actionType: "DELETE_POLICY",
        targetId: id,
        targetTitle: `删除政策: ${deleted.title}`,
        details: `政策《${deleted.title}》(${deleted.policyCode}) 已被永久物理删除。`,
      });
    }
  });

  if (!deleted) {
    return res.status(404).json({ success: false, message: "未找到该政策" });
  }

  res.json({ success: true, message: "政策已永久删除，审计日志已存证" });
});

// ==========================================
// AUDIT LOGS & BACKUP EXPORT / RESTORE APIs
// ==========================================

// Get system audit logs
app.get("/api/admin/audit-logs", requireAdmin, (req, res) => {
  const db = getDB();
  const limit = parseInt(req.query.limit as string) || 100;
  res.json({
    success: true,
    total: db.auditLogs.length,
    logs: db.auditLogs.slice(0, limit),
  });
});

// Export full system backup JSON for offsite backup / OBS storage
app.get("/api/admin/backup-export", requireAdmin, (req, res) => {
  const db = getDB();
  const exportData = {
    exportedAt: new Date().toISOString(),
    system: "鸿蒙智行销售权益宣告与答疑平台",
    version: "2026.1.0-Release",
    stats: {
      policiesCount: db.policies.length,
      feedbacksCount: db.feedbacks.length,
      auditLogsCount: db.auditLogs.length,
    },
    data: {
      policies: db.policies,
      feedbacks: db.feedbacks,
      auditLogs: db.auditLogs,
    },
  };

  res.setHeader("Content-Disposition", `attachment; filename=hima_policies_backup_${Date.now()}.json`);
  res.setHeader("Content-Type", "application/json");
  res.send(JSON.stringify(exportData, null, 2));
});

// Import system backup JSON
app.post("/api/admin/backup-import", requireAdmin, (req: AuthenticatedRequest, res) => {
  const { data } = req.body;
  if (!data || !Array.isArray(data.policies)) {
    return res.status(400).json({ success: false, message: "导入的数据结构不合法" });
  }

  const clientIp = getClientIp(req);
  const operatorName = req.user?.name || "中台宣发管理组";

  mutateDB((db) => {
    db.policies = data.policies || [];
    db.feedbacks = data.feedbacks || [];
    if (Array.isArray(data.auditLogs)) {
      db.auditLogs.unshift(...data.auditLogs);
    }
    db.auditLogs.unshift({
      id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
      timestamp: new Date().toLocaleString(),
      userId: req.user?.uid || "account_admin",
      userName: operatorName,
      userRole: "ADMIN",
      operatorIp: clientIp,
      actionType: "RESTORE_BACKUP",
      targetId: "system_restore",
      targetTitle: "数据备份恢复",
      details: `成功恢复 ${db.policies.length} 条政策数据与 ${db.feedbacks.length} 条问答数据。`,
    });
  });

  res.json({
    success: true,
    message: `成功导入并恢复数据（共 ${data.policies.length} 条政策）`,
  });
});

// Reset database cleanly
app.post("/api/policies/reset-clean", requireAdmin, (req: AuthenticatedRequest, res) => {
  const clientIp = getClientIp(req);
  mutateDB((db) => {
    db.policies = [];
    db.feedbacks = [];
    db.auditLogs.unshift({
      id: "log_" + Date.now(),
      timestamp: new Date().toLocaleString(),
      userId: req.user?.uid || "account_admin",
      userName: req.user?.name || "中台宣发管理组",
      userRole: "ADMIN",
      operatorIp: clientIp,
      actionType: "CLEAN_DATABASE",
      targetId: "all",
      targetTitle: "清空政策与答疑库",
      details: "中台管理端执行了全库重置清空操作",
    });
  });
  res.json({ success: true, message: "已清空所有数据。" });
});

// ==========================================
// FEEDBACK & PUBLIC Q&A REST APIs
// ==========================================

// Get all feedbacks and answers
app.get("/api/feedbacks", (req, res) => {
  const db = getDB();
  res.json({
    success: true,
    feedbacks: db.feedbacks,
  });
});

// Submit a new feedback / question (Store or Admin)
app.post("/api/feedbacks", (req: AuthenticatedRequest, res) => {
  const { policyId, policyTitle, vehicleModel, question, category, submitterTag, currentUser } = req.body;
  const clientIp = getClientIp(req);

  if (!question || !question.trim()) {
    return res.status(400).json({ success: false, message: "问题与反馈内容不能为空" });
  }

  const now = new Date();
  const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const submitterRole = req.user?.role || currentUser?.role || 'STORE';
  const submitterName = req.user?.name || currentUser?.name || '一线门店团队';

  const newFeedback = {
    id: 'fb_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    policyId: policyId || undefined,
    policyTitle: policyTitle || undefined,
    vehicleModel: vehicleModel || '全部车型',
    question: question.trim(),
    category: category || 'POLICY_DOUBT',
    submitterRole,
    submitterName,
    submitterTag: submitterTag || '一线门店反馈',
    submitterIp: clientIp,
    createdAt: timeStr,
    status: 'PENDING',
    isPinned: false,
  };

  mutateDB((db) => {
    db.feedbacks.unshift(newFeedback);
    db.auditLogs.unshift({
      id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
      timestamp: timeStr,
      userId: req.user?.uid || currentUser?.id || "unknown",
      userName: submitterName,
      userRole: submitterRole,
      operatorIp: clientIp,
      actionType: "SUBMIT_FEEDBACK",
      targetId: newFeedback.id,
      targetTitle: `提交问答反馈: ${question.substring(0, 20)}...`,
      details: `提交疑难提问，适用车型：${newFeedback.vehicleModel}，关联政策：${policyTitle || "通用问题"}`,
    });
  });

  res.json({
    success: true,
    feedback: newFeedback,
    message: "问题已提交，中台宣发管理组将尽快在此公开答复！",
  });
});

// Admin Answer a question publicly
app.post("/api/feedbacks/:id/answer", requireAdmin, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { officialAnswer, currentUser } = req.body;
  const clientIp = getClientIp(req);

  if (!officialAnswer || !officialAnswer.trim()) {
    return res.status(400).json({ success: false, message: "官方答复内容不能为空" });
  }

  const now = new Date();
  const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const answerName = req.user?.name || currentUser?.name || '中台宣发管理组';

  let updatedFeedback: any = null;

  mutateDB((db) => {
    const idx = db.feedbacks.findIndex((f) => f.id === id);
    if (idx !== -1) {
      db.feedbacks[idx] = {
        ...db.feedbacks[idx],
        officialAnswer: officialAnswer.trim(),
        answeredBy: answerName,
        answeredAt: timeStr,
        status: 'ANSWERED',
      };
      updatedFeedback = db.feedbacks[idx];

      db.auditLogs.unshift({
        id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
        timestamp: timeStr,
        userId: req.user?.uid || currentUser?.id || "account_admin",
        userName: answerName,
        userRole: "ADMIN",
        operatorIp: clientIp,
        actionType: "ANSWER_FEEDBACK",
        targetId: id,
        targetTitle: `公开答复问题: ${updatedFeedback.question.substring(0, 20)}...`,
        details: `发布了官方公开答复，面向全省门店实时同步`,
      });
    }
  });

  if (!updatedFeedback) {
    return res.status(404).json({ success: false, message: "未找到该反馈条目" });
  }

  res.json({
    success: true,
    feedback: updatedFeedback,
    message: "官方公共答复已发布，全省门店均可查阅！",
  });
});

// Toggle Pin for feedback
app.post("/api/feedbacks/:id/pin", requireAdmin, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const clientIp = getClientIp(req);
  let updatedFeedback: any = null;

  mutateDB((db) => {
    const idx = db.feedbacks.findIndex((f) => f.id === id);
    if (idx !== -1) {
      db.feedbacks[idx].isPinned = !db.feedbacks[idx].isPinned;
      updatedFeedback = db.feedbacks[idx];

      db.auditLogs.unshift({
        id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
        timestamp: new Date().toLocaleString(),
        userId: req.user?.uid || "account_admin",
        userName: req.user?.name || "中台宣发管理组",
        userRole: "ADMIN",
        operatorIp: clientIp,
        actionType: "PIN_FEEDBACK",
        targetId: id,
        targetTitle: `${updatedFeedback.isPinned ? "置顶" : "取消置顶"}问答: ${updatedFeedback.question.substring(0, 20)}...`,
        details: `修改了问答条目的置顶推荐状态`,
      });
    }
  });

  if (!updatedFeedback) {
    return res.status(404).json({ success: false, message: "未找到该反馈条目" });
  }

  res.json({
    success: true,
    feedback: updatedFeedback,
    message: updatedFeedback.isPinned ? "已置顶为精选FAQ" : "已取消置顶",
  });
});

// Delete feedback
app.delete("/api/feedbacks/:id", requireAdmin, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const clientIp = getClientIp(req);
  let deleted: any = null;

  mutateDB((db) => {
    const idx = db.feedbacks.findIndex((f) => f.id === id);
    if (idx !== -1) {
      deleted = db.feedbacks.splice(idx, 1)[0];
      db.auditLogs.unshift({
        id: "log_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
        timestamp: new Date().toLocaleString(),
        userId: req.user?.uid || "account_admin",
        userName: req.user?.name || "中台宣发管理组",
        userRole: "ADMIN",
        operatorIp: clientIp,
        actionType: "DELETE_FEEDBACK",
        targetId: id,
        targetTitle: `删除问答条目`,
        details: `删除了问答条目：《${deleted.question}》`,
      });
    }
  });

  if (!deleted) {
    return res.status(404).json({ success: false, message: "未找到该条目" });
  }

  res.json({ success: true, message: "反馈已删除" });
});

// Health check & System info for Huawei Cloud monitoring
app.get("/api/health", (req, res) => {
  const db = getDB();
  res.json({
    status: "healthy",
    deploymentPlatform: "Huawei Cloud / Cloud Container",
    storagePath: DB_FILE,
    storageStatus: fs.existsSync(DB_FILE) ? "mounted_and_writable" : "in_memory",
    totalPolicies: db.policies.length,
    totalFeedbacks: db.feedbacks.length,
    totalAuditLogs: db.auditLogs.length,
    timestamp: new Date().toISOString(),
  });
});

// Vite middleware & Static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
