import express, { NextFunction, Request, Response } from "express";
import path from "path";
import crypto from "crypto";
import { Pool } from "pg";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();
const app = express();
const PORT = Number(process.env.PORT || 3000);
const production = process.env.NODE_ENV === "production";
const required = ["DATABASE_URL", "ADMIN_SECRET_KEY", "STORE_SECRET_KEY", "JWT_SECRET_KEY"];
for (const name of required) {
  if (!process.env[name] || (production && process.env[name]!.startsWith("replace-"))) {
    throw new Error(`Missing secure configuration: ${name}`);
  }
}
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY!;
const STORE_SECRET_KEY = process.env.STORE_SECRET_KEY!;
const JWT_SECRET_KEY = process.env.JWT_SECRET_KEY!;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
});

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

type Role = "ADMIN" | "STORE";
interface TokenPayload { uid: string; role: Role; name: string; department: string; iat: number; exp: number; }
interface AuthRequest extends Request { user?: TokenPayload; }
const USERS = [
  { id: "account_admin", role: "ADMIN" as Role, name: "中台宣发管理组", roleTitle: "中台管理端 (政策宣发 / 答疑)", description: "负责权益发布、下线、公共答疑、统计与审计。", avatar: "", department: "鸿蒙智行营销管理中台" },
  { id: "account_store", role: "STORE" as Role, name: "一线门店团队", roleTitle: "门店查阅端 (政策查阅 / 反馈)", description: "查阅权益、提交问题与查看公共答疑。", avatar: "", department: "鸿蒙智行一线门店/交付中心" },
];
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
const makeId = (prefix: string) => `${prefix}_${crypto.randomUUID()}`;
const clientIp = (req: Request) => String(req.ip || req.socket?.remoteAddress || "unknown").slice(0, 100);
function safeEqual(input: string, expected: string) {
  const a = Buffer.from(input); const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function signToken(user: typeof USERS[number]) {
  const issued = Date.now();
  const payload: TokenPayload = { uid: user.id, role: user.role, name: user.name, department: user.department, iat: issued, exp: issued + 7 * 86400_000 };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${crypto.createHmac("sha256", JWT_SECRET_KEY).update(encoded).digest("base64url")}`;
}
function verifyToken(token?: string): TokenPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  const expected = crypto.createHmac("sha256", JWT_SECRET_KEY).update(encoded).digest("base64url");
  if (!safeEqual(signature, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as TokenPayload;
    return payload.exp > Date.now() && USERS.some((user) => user.id === payload.uid && user.role === payload.role) ? payload : null;
  } catch { return null; }
}
function authenticate(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.header("authorization");
  req.user = verifyToken(header?.startsWith("Bearer ") ? header.slice(7) : undefined) || undefined;
  next();
}
function requireUser(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ success: false, message: "登录已失效，请重新登录" });
  next();
}
function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "ADMIN") return res.status(403).json({ success: false, message: "此操作仅限中台宣发管理员" });
  next();
}
app.use(authenticate);

async function migrate() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS policy_records (
      id TEXT PRIMARY KEY, policy_code TEXT UNIQUE NOT NULL, category TEXT NOT NULL,
      status TEXT NOT NULL, start_date DATE NOT NULL, end_date DATE NOT NULL,
      payload JSONB NOT NULL, read_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS policy_records_status_idx ON policy_records(status);
    CREATE TABLE IF NOT EXISTS feedback_records (
      id TEXT PRIMARY KEY, policy_id TEXT REFERENCES policy_records(id), status TEXT NOT NULL,
      is_pinned BOOLEAN NOT NULL DEFAULT FALSE, payload JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS feedback_records_status_idx ON feedback_records(status);
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), payload JSONB NOT NULL
    );
    CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs(created_at DESC);
  `);
}
async function audit(req: AuthRequest, actionType: string, targetId: string, targetTitle: string, details: string) {
  const user = req.user!;
  const log = { id: makeId("log"), timestamp: now(), userId: user.uid, userName: user.name, userRole: user.role, operatorIp: clientIp(req), actionType, targetId, targetTitle, details };
  await pool.query("INSERT INTO audit_logs (id, payload) VALUES ($1, $2)", [log.id, log]);
}
function policyFrom(row: any) {
  const result = { ...row.payload, orderTypes: row.payload.orderTypes?.length ? row.payload.orderTypes : ["NORMAL_ORDER"], id: row.id, policyCode: row.policy_code, category: row.category, status: row.status, readCount: row.read_count, createdAt: row.created_at, updatedAt: row.updated_at };
  if (result.status !== "TAKEN_DOWN" && !result.isLongTerm && result.endDate < today()) result.status = "EXPIRED";
  return result;
}
function feedbackFrom(row: any, isPublic: boolean) {
  const item = { ...row.payload, id: row.id, policyId: row.policy_id, status: row.status, isPinned: row.is_pinned, createdAt: row.created_at, updatedAt: row.updated_at };
  if (!isPublic) return item;
  const { question: _question, submitterName: _name, submitterTag: _tag, submitterIp: _ip, ...publicItem } = item;
  return { ...publicItem, question: item.publicQuestion || "政策执行相关问题" };
}
function validatePolicy(input: any): string | null {
  if (!input || typeof input !== "object") return "政策内容无效";
  if (!String(input.title || "").trim()) return "请填写权益标题";
  if (!String(input.content || "").trim()) return "请填写权益详细规则";
  if (!String(input.value || "").trim()) return "请填写权益金额或补贴标准";
  if (!["DIRECT_SUBSIDY", "DARK_SUBSIDY"].includes(input.category)) return "请选择权益类型";
  if (!Array.isArray(input.vehicleModels) || !input.vehicleModels.length) return "请至少选择一个适用车型";
  if (!Array.isArray(input.orderTypes) || !input.orderTypes.length || input.orderTypes.some((type: string) => !["DISPLAY_VEHICLE", "IN_STOCK", "NORMAL_ORDER"].includes(type))) return "请至少选择一个订单类型标签";
  if (!input.startDate || !input.endDate || input.startDate > input.endDate) return "请正确填写生效与截止日期";
  return null;
}
const attempts = new Map<string, { count: number; resetAt: number }>();
function allowLogin(ip: string) {
  const current = attempts.get(ip); const timestamp = Date.now();
  if (!current || current.resetAt < timestamp) { attempts.set(ip, { count: 1, resetAt: timestamp + 15 * 60_000 }); return true; }
  current.count += 1; return current.count <= 8;
}

app.post("/api/auth/login", async (req, res, next) => {
  const { role, password } = req.body || {}; const ip = clientIp(req);
  if (!allowLogin(ip)) return res.status(429).json({ success: false, message: "尝试次数过多，请 15 分钟后重试" });
  const user = USERS.find((item) => item.role === role);
  const expected = role === "ADMIN" ? ADMIN_SECRET_KEY : role === "STORE" ? STORE_SECRET_KEY : "";
  if (!user || typeof password !== "string" || !safeEqual(password.trim(), expected)) return res.status(401).json({ success: false, message: "账号类型或口令错误" });
  attempts.delete(ip);
  const userPayload: TokenPayload = { uid: user.id, role: user.role, name: user.name, department: user.department, iat: Date.now(), exp: Date.now() + 7 * 86400_000 };
  try { await audit({ user: userPayload } as AuthRequest, "LOGIN_SUCCESS", user.id, `登录: ${user.roleTitle}`, `IP: ${ip} 口令校验通过`); } catch (error) { next(error); return; }
  res.json({ success: true, user, token: signToken(user) });
});
app.get("/api/auth/me", requireUser, (req: AuthRequest, res) => res.json({ success: true, user: USERS.find((user) => user.id === req.user!.uid) }));
app.get("/api/auth/users", (_req, res) => res.json({ success: true, users: USERS }));

app.get("/api/policies", requireUser, async (req: AuthRequest, res, next) => {
  try {
    const rows = (await pool.query("SELECT * FROM policy_records ORDER BY created_at DESC")).rows.map(policyFrom);
    res.json({ success: true, policies: req.user!.role === "ADMIN" ? rows : rows.filter((policy) => policy.status !== "TAKEN_DOWN"), total: rows.length });
  } catch (error) { next(error); }
});
app.post("/api/policies", requireAdmin, async (req: AuthRequest, res, next) => {
  const drafts = req.body?.policies;
  if (!Array.isArray(drafts) || !drafts.length) return res.status(400).json({ success: false, message: "至少需要一条有效权益" });
  const issue = drafts.map(validatePolicy).find(Boolean); if (issue) return res.status(400).json({ success: false, message: issue });
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const count = Number((await db.query("SELECT COUNT(*)::int AS count FROM policy_records")).rows[0].count);
    const codeMonth = today().slice(0, 7).replace("-", ""); const created: any[] = [];
    for (const [index, draft] of drafts.entries()) {
      const createdAt = now(); const policyId = makeId("policy"); const policyCode = String(draft.policyCode || `HM-HB-${codeMonth}-${String(count + index + 1).padStart(3, "0")}`);
      const policy = {
        ...draft, orderTypes: draft.orderTypes || ["NORMAL_ORDER"], id: policyId, policyCode, title: draft.title.trim(), content: draft.content.trim(), value: draft.value.trim(),
        targetRegions: draft.targetRegions || ["全省通用"], eligibility: draft.eligibility || "政策有效期内符合条件的客户",
        precautions: draft.precautions || "请严格按合规口径执行。", internalBriefing: draft.internalBriefing || "请按官方规范向客户介绍。",
        status: "ACTIVE", creatorName: req.user!.name, creatorRole: req.user!.role, createdAt, updatedAt: createdAt, version: 1,
        versionHistory: [{ version: 1, versionStr: "V1.0 (初始发布)", ...draft, updatedBy: req.user!.name, updatedRole: req.user!.role, updatedAt: createdAt, changeType: "CREATE", changeSummary: "管理员直接发布权益" }],
      };
      await db.query("INSERT INTO policy_records (id,policy_code,category,status,start_date,end_date,payload) VALUES ($1,$2,$3,'ACTIVE',$4,$5,$6)", [policyId, policyCode, policy.category, policy.startDate, policy.endDate, policy]);
      created.push(policy);
    }
    await db.query("COMMIT");
    await Promise.all(created.map((policy) => audit(req, "CREATE_POLICY", policy.id, `发布权益: ${policy.title}`, `类别: ${policy.category}; 金额: ${policy.value}`)));
    res.status(201).json({ success: true, policies: created, message: `已发布 ${created.length} 条权益` });
  } catch (error) { await db.query("ROLLBACK"); next(error); } finally { db.release(); }
});
app.put("/api/policies/:id", requireAdmin, async (req: AuthRequest, res, next) => {
  const input = req.body?.updatedPolicy; const issue = validatePolicy(input); if (issue) return res.status(400).json({ success: false, message: issue });
  const db = await pool.connect();
  try {
    await db.query("BEGIN"); const found = await db.query("SELECT * FROM policy_records WHERE id=$1 FOR UPDATE", [req.params.id]);
    if (!found.rowCount) { await db.query("ROLLBACK"); return res.status(404).json({ success: false, message: "未找到该权益" }); }
    const previous = policyFrom(found.rows[0]); if (previous.status === "TAKEN_DOWN") { await db.query("ROLLBACK"); return res.status(409).json({ success: false, message: "已下线权益不可编辑，请新建一条权益" }); }
    const version = Number(previous.version || 1) + 1; const updatedAt = now();
    const policy = { ...previous, ...input, id: previous.id, policyCode: previous.policyCode, status: "ACTIVE", creatorName: previous.creatorName, creatorRole: previous.creatorRole, createdAt: previous.createdAt, updatedAt, version, versionHistory: [{ version, versionStr: `V${version}.0 (修订版本)`, ...input, updatedBy: req.user!.name, updatedRole: req.user!.role, updatedAt, changeType: "UPDATE", changeSummary: "管理员修订权益内容" }, ...(previous.versionHistory || [])] };
    await db.query("UPDATE policy_records SET category=$2,status='ACTIVE',start_date=$3,end_date=$4,payload=$5,updated_at=NOW() WHERE id=$1", [policy.id, policy.category, policy.startDate, policy.endDate, policy]);
    await db.query("COMMIT"); await audit(req, "UPDATE_POLICY", policy.id, `修订权益: ${policy.title}`, `版本升级为 V${version}.0`);
    res.json({ success: true, policy, message: "权益已更新并保存历史版本" });
  } catch (error) { await db.query("ROLLBACK"); next(error); } finally { db.release(); }
});
app.post("/api/policies/:id/takedown", requireAdmin, async (req: AuthRequest, res, next) => {
  const db = await pool.connect();
  try {
    await db.query("BEGIN"); const found = await db.query("SELECT * FROM policy_records WHERE id=$1 FOR UPDATE", [req.params.id]);
    if (!found.rowCount) { await db.query("ROLLBACK"); return res.status(404).json({ success: false, message: "未找到该权益" }); }
    const previous = policyFrom(found.rows[0]); if (previous.status === "TAKEN_DOWN") { await db.query("ROLLBACK"); return res.status(409).json({ success: false, message: "该权益已下线" }); }
    const updatedAt = now(); const reason = String(req.body?.takeDownReason || "中台统一调整").trim();
    const policy = { ...previous, status: "TAKEN_DOWN", takeDownReason: reason, takeDownTime: updatedAt, takeDownUserName: req.user!.name, updatedAt, versionHistory: [{ version: previous.version || 1, versionStr: `V${previous.version || 1}.0 (已下线)`, ...previous, updatedBy: req.user!.name, updatedRole: req.user!.role, updatedAt, changeType: "TAKEDOWN", changeSummary: `下线原因：${reason}` }, ...(previous.versionHistory || [])] };
    await db.query("UPDATE policy_records SET status='TAKEN_DOWN',payload=$2,updated_at=NOW() WHERE id=$1", [policy.id, policy]);
    await db.query("COMMIT"); await audit(req, "TAKEDOWN_POLICY", policy.id, `下线权益: ${policy.title}`, `原因: ${reason}`);
    res.json({ success: true, policy, message: "权益已下线并归档，历史记录将永久保留" });
  } catch (error) { await db.query("ROLLBACK"); next(error); } finally { db.release(); }
});
app.post("/api/policies/:id/view", requireUser, async (req, res, next) => {
  try { const found = await pool.query("UPDATE policy_records SET read_count=read_count+1 WHERE id=$1 RETURNING read_count", [req.params.id]); if (!found.rowCount) return res.status(404).json({ success: false, message: "未找到该权益" }); res.json({ success: true, readCount: found.rows[0].read_count }); } catch (error) { next(error); }
});
app.get("/api/policies/:id/history", requireAdmin, async (req, res, next) => {
  try {
    const found = await pool.query("SELECT * FROM policy_records WHERE id=$1", [req.params.id]); if (!found.rowCount) return res.status(404).json({ success: false, message: "未找到该权益" });
    const policy = policyFrom(found.rows[0]); const logs = await pool.query("SELECT payload FROM audit_logs WHERE payload->>'targetId'=$1 ORDER BY created_at DESC", [policy.id]);
    res.json({ success: true, policyId: policy.id, title: policy.title, currentVersion: policy.version, versionHistory: policy.versionHistory || [], auditLogs: logs.rows.map((row) => row.payload) });
  } catch (error) { next(error); }
});

app.get("/api/feedbacks", requireUser, async (req: AuthRequest, res, next) => {
  try {
    const query = req.user!.role === "ADMIN" ? "SELECT * FROM feedback_records ORDER BY is_pinned DESC,created_at DESC" : "SELECT * FROM feedback_records WHERE status='ANSWERED' ORDER BY is_pinned DESC,updated_at DESC";
    const result = await pool.query(query);
    res.json({ success: true, feedbacks: result.rows.map((row) => feedbackFrom(row, req.user!.role !== "ADMIN")) });
  } catch (error) { next(error); }
});
app.post("/api/feedbacks", requireUser, async (req: AuthRequest, res, next) => {
  const { policyId, vehicleModel, question, category, submitterTag } = req.body || {};
  if (!String(question || "").trim()) return res.status(400).json({ success: false, message: "请填写问题或反馈内容" });
  try {
    let policyTitle: string | undefined;
    if (policyId) { const policy = await pool.query("SELECT payload FROM policy_records WHERE id=$1", [policyId]); if (!policy.rowCount) return res.status(400).json({ success: false, message: "关联权益不存在" }); policyTitle = policy.rows[0].payload.title; }
    const feedback = { id: makeId("feedback"), policyId: policyId || null, policyTitle, vehicleModel: vehicleModel || "全部车型", question: String(question).trim(), category: category || "POLICY_DOUBT", submitterRole: req.user!.role, submitterName: req.user!.name, submitterTag: String(submitterTag || "一线门店反馈").trim().slice(0, 50), submitterIp: clientIp(req), status: "PENDING", isPinned: false };
    await pool.query("INSERT INTO feedback_records (id,policy_id,status,is_pinned,payload) VALUES ($1,$2,'PENDING',FALSE,$3)", [feedback.id, feedback.policyId, feedback]);
    await audit(req, "SUBMIT_FEEDBACK", feedback.id, `提交问题: ${feedback.question.slice(0, 30)}`, `关联权益: ${policyTitle || "通用"}`);
    res.status(201).json({ success: true, feedback, message: "问题已提交，仅中台管理员可见原始内容" });
  } catch (error) { next(error); }
});
app.post("/api/feedbacks/:id/answer", requireAdmin, async (req: AuthRequest, res, next) => {
  const officialAnswer = String(req.body?.officialAnswer || "").trim(); const publicQuestion = String(req.body?.publicQuestion || "").trim();
  if (!officialAnswer) return res.status(400).json({ success: false, message: "请填写公共答复" });
  try {
    const found = await pool.query("SELECT * FROM feedback_records WHERE id=$1", [req.params.id]); if (!found.rowCount) return res.status(404).json({ success: false, message: "未找到该问题" });
    const previous = feedbackFrom(found.rows[0], false); const feedback = { ...previous, officialAnswer, publicQuestion: publicQuestion || previous.publicQuestion || `关于「${previous.policyTitle || "权益政策"}」的执行答疑`, answeredBy: req.user!.name, answeredAt: now(), status: "ANSWERED" };
    await pool.query("UPDATE feedback_records SET status='ANSWERED',payload=$2,updated_at=NOW() WHERE id=$1", [feedback.id, feedback]);
    await audit(req, "ANSWER_FEEDBACK", feedback.id, "发布公共答疑", `关联权益: ${feedback.policyTitle || "通用"}`);
    res.json({ success: true, feedback, message: "公共答疑已发布，员工仅能看到整理后的问题与答复" });
  } catch (error) { next(error); }
});
app.post("/api/feedbacks/:id/pin", requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const found = await pool.query("UPDATE feedback_records SET is_pinned=NOT is_pinned,updated_at=NOW() WHERE id=$1 AND status='ANSWERED' RETURNING *", [req.params.id]);
    if (!found.rowCount) return res.status(404).json({ success: false, message: "仅已答复的问题可置顶" });
    const feedback = feedbackFrom(found.rows[0], false); await audit(req, "PIN_FEEDBACK", feedback.id, "更新公共答疑置顶状态", feedback.isPinned ? "置顶 FAQ" : "取消置顶 FAQ");
    res.json({ success: true, feedback, message: feedback.isPinned ? "已置顶为 FAQ" : "已取消置顶" });
  } catch (error) { next(error); }
});
// Withdrawing a public answer never deletes the original employee question or audit trail.
app.delete("/api/feedbacks/:id/answer", requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const found = await pool.query("SELECT * FROM feedback_records WHERE id=$1", [req.params.id]);
    if (!found.rowCount) return res.status(404).json({ success: false, message: "未找到该问题" });
    const previous = feedbackFrom(found.rows[0], false);
    if (previous.status !== "ANSWERED") return res.status(409).json({ success: false, message: "该问题尚未公开答复" });
    const { officialAnswer: _answer, publicQuestion: _publicQuestion, answeredBy: _answeredBy, answeredAt: _answeredAt, ...feedback } = previous;
    const pending = { ...feedback, status: "PENDING", isPinned: false };
    await pool.query("UPDATE feedback_records SET status='PENDING',is_pinned=FALSE,payload=$2,updated_at=NOW() WHERE id=$1", [pending.id, pending]);
    await audit(req, "WITHDRAW_PUBLIC_ANSWER", pending.id, "撤回公共答疑", `保留原始问题，等待重新整理答复`);
    res.json({ success: true, feedback: pending, message: "公共答疑已撤回，原始问题已保留供管理员重新处理" });
  } catch (error) { next(error); }
});
app.get("/api/admin/audit-logs", requireAdmin, async (req, res, next) => {
  try { const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500); const logs = await pool.query("SELECT payload FROM audit_logs ORDER BY created_at DESC LIMIT $1", [limit]); res.json({ success: true, total: logs.rowCount, logs: logs.rows.map((row) => row.payload) }); } catch (error) { next(error); }
});
app.get("/api/admin/statistics", requireAdmin, async (_req, res, next) => {
  try {
    const [policies, feedbacks] = await Promise.all([pool.query("SELECT status,COUNT(*)::int AS count,COALESCE(SUM(read_count),0)::int AS reads FROM policy_records GROUP BY status"), pool.query("SELECT status,COUNT(*)::int AS count FROM feedback_records GROUP BY status")]);
    res.json({ success: true, policies: policies.rows, feedbacks: feedbacks.rows });
  } catch (error) { next(error); }
});
app.get("/api/health", async (_req, res) => {
  try { await pool.query("SELECT 1"); res.json({ status: "healthy", database: "connected", timestamp: now() }); } catch { res.status(503).json({ status: "unhealthy", database: "unavailable" }); }
});
app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => { console.error(error); res.status(500).json({ success: false, message: "服务器暂时无法处理请求" }); });

async function start() {
  await migrate();
  if (!production) { const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" }); app.use(vite.middlewares); }
  else { const dist = path.join(process.cwd(), "dist"); app.use(express.static(dist)); app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html"))); }
  app.listen(PORT, "0.0.0.0", () => console.log(`HIMA platform listening on ${PORT}`));
}
start().catch((error) => { console.error("Unable to start platform", error); process.exit(1); });
