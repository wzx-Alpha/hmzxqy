import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limit for base64 screenshots
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Server-side database file path
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 极简双级通用账号
const SEED_USERS = [
  {
    id: 'account_admin',
    role: 'ADMIN',
    name: '中台宣发管理组',
    roleTitle: '中台管理端 (政策宣发 / 答疑)',
    description: '具备政策权益宣告发布(手动录入)、政策下架/编辑、公共答疑回复等全量权限。',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    department: '鸿蒙智行营销管理中台',
    password: 'hmzxdmdm',
  },
  {
    id: 'account_store',
    role: 'STORE',
    name: '一线门店团队',
    roleTitle: '门店查阅端 (政策查阅 / 反馈)',
    description: '全省各门店及销售顾问通用，支持政策速查、销售话术复制、提交疑难问题与执行反馈。',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80',
    department: '鸿蒙智行一线门店/交付中心',
    password: 'hmzx2026',
  },
];

const SEED_POLICIES: any[] = [];
const SEED_FEEDBACK: any[] = [];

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
        users: SEED_USERS, // Always use clean 2-tier users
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
  ADMIN: "hmzxdmdm",
  STORE: "hmzx2026",
};

// Login verification
app.post("/api/auth/login", (req, res) => {
  const { role, password } = req.body;

  if (!role || !password) {
    return res.status(400).json({ success: false, message: "请选择层级并输入密码" });
  }

  const expected = ROLE_PASSWORDS[role];
  if (!expected) {
    return res.status(400).json({ success: false, message: "无效的登录层级" });
  }

  const user = SEED_USERS.find((u) => u.role === role);
  if (!user) {
    return res.status(404).json({ success: false, message: "账号不存在" });
  }

  if (password.trim() !== expected && password.trim() !== user.password) {
    return res.status(401).json({
      success: false,
      message: "口令密码错误，请核对后重试",
    });
  }

  mutateDB((db) => {
    db.auditLogs.unshift({
      id: "log_" + Date.now(),
      timestamp: new Date().toLocaleString(),
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      actionType: "LOGIN",
      targetId: user.id,
      targetTitle: `登录: ${user.name} (${user.roleTitle})`,
      details: `成功登录系统，权限级别：${user.role}`,
    });
  });

  return res.json({
    success: true,
    user,
    token: `hima_token_${user.id}_${Date.now()}`,
  });
});

// Get all universal users
app.get("/api/auth/users", (req, res) => {
  res.json({
    success: true,
    users: SEED_USERS,
    rolePasswords: ROLE_PASSWORDS,
  });
});

// ==========================================
// POLICIES REST APIs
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

// Create policy / policies (Batch support from OCR or direct manual input)
app.post("/api/policies", (req, res) => {
  const { policies, currentUser } = req.body;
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

  policies.forEach((p: any, idx: number) => {
    const sequenceNum = String(currentCount + idx + 1).padStart(3, "0");
    const policyCode = p.policyCode || `HM-HB-${ym}-${sequenceNum}`;
    const policyId = p.id || `policy_${Date.now()}_${idx}`;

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
      creatorName: currentUser?.name || "中台宣发管理组",
      creatorRole: currentUser?.role || "ADMIN",
      createdAt: timeStr,
      updatedAt: timeStr,
      version: 1.0,
      readCount: 0,
    };

    createdPolicies.push(newPolicy);
  });

  mutateDB((db) => {
    db.policies.unshift(...createdPolicies);
    db.auditLogs.unshift({
      id: "log_" + Date.now(),
      timestamp: timeStr,
      userId: currentUser?.id || "account_admin",
      userName: currentUser?.name || "中台宣发管理组",
      userRole: "ADMIN",
      actionType: "CREATE_POLICY",
      targetId: createdPolicies[0].id,
      targetTitle: `宣发新政策: ${createdPolicies[0].title}`,
      details: `中台发布了 ${createdPolicies.length} 条销售权益政策`,
    });
  });

  res.json({
    success: true,
    policies: createdPolicies,
    message: `已成功宣发 ${createdPolicies.length} 条销售权益政策`,
  });
});

// Update an existing policy
app.put("/api/policies/:id", (req, res) => {
  const { id } = req.params;
  const { updatedPolicy, currentUser } = req.body;
  let policyResult: any = null;

  mutateDB((db) => {
    const idx = db.policies.findIndex((p) => p.id === id);
    if (idx !== -1) {
      const now = new Date().toLocaleString();
      const prev = db.policies[idx];
      const newVersion = (prev.version || 1.0) + 0.1;

      db.policies[idx] = {
        ...prev,
        ...updatedPolicy,
        version: parseFloat(newVersion.toFixed(1)),
        updatedAt: now,
      };

      policyResult = db.policies[idx];

      db.auditLogs.unshift({
        id: "log_" + Date.now(),
        timestamp: now,
        userId: currentUser?.id || "account_admin",
        userName: currentUser?.name || "中台宣发管理组",
        userRole: "ADMIN",
        actionType: "UPDATE_POLICY",
        targetId: id,
        targetTitle: `更新政策: ${policyResult.title}`,
        details: `政策内容已更新 (版本升级至 V${policyResult.version})`,
      });
    }
  });

  if (!policyResult) {
    return res.status(404).json({ success: false, message: "未找到该政策" });
  }

  res.json({ success: true, policy: policyResult, message: "政策已成功更新" });
});

// Emergency takedown
app.post("/api/policies/:id/takedown", (req, res) => {
  const { id } = req.params;
  const { takeDownReason, currentUser } = req.body;
  let policyResult: any = null;

  mutateDB((db) => {
    const idx = db.policies.findIndex((p) => p.id === id);
    if (idx !== -1) {
      const now = new Date().toLocaleString();
      db.policies[idx].status = "TAKEN_DOWN";
      db.policies[idx].takeDownReason = takeDownReason || "中台宣告紧急下架";
      db.policies[idx].takeDownTime = now;
      db.policies[idx].takeDownUserName = currentUser?.name || "中台宣发管理组";
      db.policies[idx].updatedAt = now;

      policyResult = db.policies[idx];

      db.auditLogs.unshift({
        id: "log_" + Date.now(),
        timestamp: now,
        userId: currentUser?.id || "account_admin",
        userName: currentUser?.name || "中台宣发管理组",
        userRole: "ADMIN",
        actionType: "TAKEDOWN_POLICY",
        targetId: id,
        targetTitle: policyResult.title,
        details: `执行下架操作。原因：${policyResult.takeDownReason}`,
      });
    }
  });

  if (!policyResult) {
    return res.status(404).json({ success: false, message: "未找到该政策" });
  }

  res.json({ success: true, policy: policyResult });
});

// Delete a policy permanently
app.delete("/api/policies/:id", (req, res) => {
  const { id } = req.params;
  let deleted: any = null;

  mutateDB((db) => {
    const idx = db.policies.findIndex((p) => p.id === id);
    if (idx !== -1) {
      deleted = db.policies.splice(idx, 1)[0];
    }
  });

  if (!deleted) {
    return res.status(404).json({ success: false, message: "未找到该政策" });
  }

  res.json({ success: true, message: "政策已永久删除" });
});

// Reset database cleanly
app.post("/api/policies/reset-clean", (req, res) => {
  mutateDB((db) => {
    db.policies = [];
    db.feedbacks = [];
  });
  res.json({ success: true, message: "已清空所有数据。" });
});

// Seed default policies & feedback
app.post("/api/policies/seed-default", (req, res) => {
  mutateDB((db) => {
    db.policies = JSON.parse(JSON.stringify(SEED_POLICIES));
    db.feedbacks = JSON.parse(JSON.stringify(SEED_FEEDBACK));
  });
  res.json({ success: true, message: "已成功重置为标准示例库。" });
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
app.post("/api/feedbacks", (req, res) => {
  const { policyId, policyTitle, vehicleModel, question, category, submitterTag, currentUser } = req.body;

  if (!question || !question.trim()) {
    return res.status(400).json({ success: false, message: "问题与反馈内容不能为空" });
  }

  const now = new Date();
  const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const newFeedback = {
    id: 'fb_' + Date.now(),
    policyId: policyId || undefined,
    policyTitle: policyTitle || undefined,
    vehicleModel: vehicleModel || '全部车型',
    question: question.trim(),
    category: category || 'POLICY_DOUBT',
    submitterRole: currentUser?.role || 'STORE',
    submitterName: currentUser?.name || '一线门店团队',
    submitterTag: submitterTag || '一线门店反馈',
    createdAt: timeStr,
    status: 'PENDING',
    isPinned: false,
  };

  mutateDB((db) => {
    db.feedbacks.unshift(newFeedback);
  });

  res.json({
    success: true,
    feedback: newFeedback,
    message: "问题已提交，中台宣发管理组将尽快在此公开答复！",
  });
});

// Admin Answer a question publicly
app.post("/api/feedbacks/:id/answer", (req, res) => {
  const { id } = req.params;
  const { officialAnswer, currentUser } = req.body;

  if (!officialAnswer || !officialAnswer.trim()) {
    return res.status(400).json({ success: false, message: "官方答复内容不能为空" });
  }

  const now = new Date();
  const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  let updatedFeedback: any = null;

  mutateDB((db) => {
    const idx = db.feedbacks.findIndex((f) => f.id === id);
    if (idx !== -1) {
      db.feedbacks[idx] = {
        ...db.feedbacks[idx],
        officialAnswer: officialAnswer.trim(),
        answeredBy: currentUser?.name || '中台宣发管理组',
        answeredAt: timeStr,
        status: 'ANSWERED',
      };
      updatedFeedback = db.feedbacks[idx];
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
app.post("/api/feedbacks/:id/pin", (req, res) => {
  const { id } = req.params;
  let updatedFeedback: any = null;

  mutateDB((db) => {
    const idx = db.feedbacks.findIndex((f) => f.id === id);
    if (idx !== -1) {
      db.feedbacks[idx].isPinned = !db.feedbacks[idx].isPinned;
      updatedFeedback = db.feedbacks[idx];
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
app.delete("/api/feedbacks/:id", (req, res) => {
  const { id } = req.params;
  let deleted = false;

  mutateDB((db) => {
    const idx = db.feedbacks.findIndex((f) => f.id === id);
    if (idx !== -1) {
      db.feedbacks.splice(idx, 1);
      deleted = true;
    }
  });

  if (!deleted) {
    return res.status(404).json({ success: false, message: "未找到该条目" });
  }

  res.json({ success: true, message: "反馈已删除" });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    totalPolicies: getDB().policies.length,
    totalFeedbacks: getDB().feedbacks.length,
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
