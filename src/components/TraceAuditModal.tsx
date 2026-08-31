import React, { useState, useEffect } from 'react';
import { 
  X, 
  ShieldCheck, 
  History, 
  Download, 
  Upload, 
  Server, 
  Lock, 
  Terminal, 
  Database, 
  RefreshCw, 
  Check, 
  Copy, 
  Key, 
  Globe, 
  CloudRain, 
  FileText,
  AlertTriangle,
  Search,
  Layers,
  ArrowRight
} from 'lucide-react';
import { UserAccount } from '../types';

interface TraceAuditModalProps {
  currentUser: UserAccount;
  authToken: string | null;
  onClose: () => void;
  onRefreshData: () => void;
  onShowToast: (msg: string) => void;
}

interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: string;
  operatorIp?: string;
  actionType: string;
  targetId: string;
  targetTitle: string;
  details: string;
}

export const TraceAuditModal: React.FC<TraceAuditModalProps> = ({
  currentUser,
  authToken,
  onClose,
  onRefreshData,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<'AUDIT_LOGS' | 'HUAWEI_CLOUD_GUIDE' | 'BACKUP_EXPORT'>('AUDIT_LOGS');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedActionFilter, setSelectedActionFilter] = useState('ALL');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const fetchAuditLogs = async () => {
    setIsLoadingLogs(true);
    try {
      const res = await fetch('/api/admin/audit-logs?limit=200', {
        headers: {
          'Authorization': `Bearer ${authToken || ''}`,
        },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.logs)) {
        setAuditLogs(data.logs);
      }
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, [authToken]);

  const copySnippet = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(id);
    onShowToast('代码已复制到剪贴板');
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleExportBackup = async () => {
    setIsExporting(true);
    try {
      const res = await fetch('/api/admin/backup-export', {
        headers: {
          'Authorization': `Bearer ${authToken || ''}`,
        },
      });
      if (!res.ok) throw new Error('导出备份失败');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hima_policy_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      onShowToast('数据备份已生成并下载成功！');
    } catch (err) {
      onShowToast('导出备份失败，请检查网络权限');
    } finally {
      setIsExporting(false);
    }
  };

  const filteredLogs = auditLogs.filter((log) => {
    if (selectedActionFilter !== 'ALL' && log.actionType !== selectedActionFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = log.userName.toLowerCase().includes(q);
      const matchTitle = log.targetTitle.toLowerCase().includes(q);
      const matchDetails = log.details.toLowerCase().includes(q);
      const matchIp = (log.operatorIp || '').toLowerCase().includes(q);
      const matchType = log.actionType.toLowerCase().includes(q);
      if (!matchName && !matchTitle && !matchDetails && !matchIp && !matchType) return false;
    }
    return true;
  });

  const getActionBadge = (type: string) => {
    switch (type) {
      case 'CREATE_POLICY':
        return <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">政策宣告发布</span>;
      case 'UPDATE_POLICY':
        return <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-semibold">修订政策版本</span>;
      case 'TAKEDOWN_POLICY':
        return <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-semibold">紧急下架</span>;
      case 'DELETE_POLICY':
        return <span className="px-2 py-0.5 rounded bg-red-900/40 text-red-300 border border-red-500/30 text-[10px] font-semibold">物理删除</span>;
      case 'SUBMIT_FEEDBACK':
        return <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-semibold">门店提问</span>;
      case 'ANSWER_FEEDBACK':
        return <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-semibold">官方答复</span>;
      case 'PIN_FEEDBACK':
        return <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">置顶精选</span>;
      case 'LOGIN_SUCCESS':
        return <span className="px-2 py-0.5 rounded bg-zinc-500/20 text-zinc-300 border border-zinc-500/30 text-[10px] font-semibold">鉴权登入</span>;
      case 'LOGIN_FAILED':
        return <span className="px-2 py-0.5 rounded bg-rose-950 text-rose-400 border border-rose-600 text-[10px] font-bold">登录被拒</span>;
      default:
        return <span className="px-2 py-0.5 rounded bg-zinc-700/50 text-zinc-300 text-[10px] font-medium">{type}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#12141B] border border-white/10 w-full max-w-5xl rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-white/10 bg-[#0F1116] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">中台数据溯源、安全审计与华为云部署</h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                  全量存证生效中
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                每笔政策宣告、版本修订、下架与答复均附带操作人角色、时间戳与数字快照，支持持久化审计与灾备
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

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-white/10 bg-[#0D0F14] text-xs font-semibold">
          <button
            onClick={() => setActiveTab('AUDIT_LOGS')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'AUDIT_LOGS'
                ? 'text-blue-400 border-blue-500'
                : 'text-zinc-400 border-transparent hover:text-zinc-200'
            }`}
          >
            <History className="w-4 h-4" />
            <span>全量操作审计与溯源日志 ({auditLogs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('HUAWEI_CLOUD_GUIDE')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'HUAWEI_CLOUD_GUIDE'
                ? 'text-blue-400 border-blue-500'
                : 'text-zinc-400 border-transparent hover:text-zinc-200'
            }`}
          >
            <Server className="w-4 h-4" />
            <span>华为云公网部署实操方案</span>
          </button>

          <button
            onClick={() => setActiveTab('BACKUP_EXPORT')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'BACKUP_EXPORT'
                ? 'text-blue-400 border-blue-500'
                : 'text-zinc-400 border-transparent hover:text-zinc-200'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>数据持久化与容灾备份</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-zinc-300">
          
          {/* TAB 1: AUDIT LOGS */}
          {activeTab === 'AUDIT_LOGS' && (
            <div className="space-y-4">
              
              {/* Controls bar */}
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜索操作人、政策编号、IP或内容..."
                    className="w-full pl-9 pr-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                  <select
                    value={selectedActionFilter}
                    onChange={(e) => setSelectedActionFilter(e.target.value)}
                    className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                  >
                    <option value="ALL">全部操作类型</option>
                    <option value="CREATE_POLICY">政策宣告发布</option>
                    <option value="UPDATE_POLICY">政策版本修订</option>
                    <option value="TAKEDOWN_POLICY">紧急下架</option>
                    <option value="DELETE_POLICY">物理删除</option>
                    <option value="SUBMIT_FEEDBACK">门店提问</option>
                    <option value="ANSWER_FEEDBACK">官方答复</option>
                    <option value="LOGIN_SUCCESS">登录鉴权</option>
                    <option value="LOGIN_FAILED">拦截尝试</option>
                  </select>

                  <button
                    onClick={fetchAuditLogs}
                    disabled={isLoadingLogs}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 transition-colors cursor-pointer"
                    title="刷新日志"
                  >
                    <RefreshCw className={`w-4 h-4 ${isLoadingLogs ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Logs Table / List */}
              <div className="border border-white/10 rounded-xl overflow-hidden bg-[#0F1116]">
                {filteredLogs.length === 0 ? (
                  <div className="p-8 text-center text-zinc-500 space-y-2">
                    <History className="w-8 h-8 mx-auto text-zinc-600" />
                    <p>暂无符合条件的审计溯源日志</p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/5 max-h-[50vh] overflow-y-auto">
                    {filteredLogs.map((log) => (
                      <div key={log.id} className="p-3.5 hover:bg-white/[0.02] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {getActionBadge(log.actionType)}
                            <span className="font-bold text-white text-xs">{log.targetTitle}</span>
                          </div>
                          <p className="text-zinc-400 text-[11px] leading-relaxed">
                            {log.details}
                          </p>
                        </div>

                        <div className="sm:text-right shrink-0 space-y-0.5 text-[11px] text-zinc-500">
                          <div className="text-zinc-300 font-medium">{log.userName} ({log.userRole})</div>
                          <div className="font-mono text-[10px] text-zinc-500">{log.timestamp}</div>
                          {log.operatorIp && (
                            <div className="text-[10px] text-zinc-500 font-mono">来源IP: {log.operatorIp}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: HUAWEI CLOUD GUIDE */}
          {activeTab === 'HUAWEI_CLOUD_GUIDE' && (
            <div className="space-y-6">
              
              {/* Architecture Intro */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-blue-900/30 via-indigo-900/20 to-blue-900/30 border border-blue-500/30 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-blue-300">
                  <Globe className="w-4 h-4 text-blue-400" />
                  <span>华为云 (Huawei Cloud) 生产级高可用公网部署方案</span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  本系统已原生适配基于容器化 (Docker) 与 Node.js 生产环境，支持通过华为云 <strong>ECS (弹性云服务器)</strong> 或 <strong>Flexus 云服务器</strong> + <strong>EVS 持久化云硬盘</strong> 进行一键公网发布，并通过密钥鉴权与 Nginx HTTPS 保护业务数据。
                </p>
              </div>

              {/* Step 1: ECS & Security Group */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white text-sm flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">1</span>
                    <span>华为云资源选型与安全组端口开放</span>
                  </h4>
                </div>
                <ul className="list-disc list-inside space-y-1.5 text-zinc-400 leading-relaxed text-xs">
                  <li><strong>推荐配置：</strong>华为云 ECS 或 Flexus X 实例 (2核4G 或 2核2G，操作系统推荐 Ubuntu 22.04 LTS 或 OpenEuler 22.03)。</li>
                  <li><strong>安全组入方向规则 (Security Group)：</strong>
                    <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <div className="p-2 rounded bg-black/40 border border-white/10 font-mono text-zinc-200">TCP 80 (HTTP)</div>
                      <div className="p-2 rounded bg-black/40 border border-white/10 font-mono text-emerald-300">TCP 443 (HTTPS)</div>
                      <div className="p-2 rounded bg-black/40 border border-white/10 font-mono text-blue-300">TCP 3000 (应用端口)</div>
                      <div className="p-2 rounded bg-black/40 border border-white/10 font-mono text-amber-300">TCP 22 (SSH远程管理)</div>
                    </div>
                  </li>
                </ul>
              </div>

              {/* Step 2: Environment & Secret Keys */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white text-sm flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">2</span>
                    <span>生产环境密钥配置 (.env 环境变量)</span>
                  </h4>
                  <button
                    onClick={() => copySnippet('env', `ADMIN_SECRET_KEY="hmzxdmdm"\nSTORE_SECRET_KEY="hmzx2026"\nJWT_SECRET_KEY="hima_jwt_secure_key_2026_x9k2"\nDATA_STORAGE_DIR="/var/data/hima"\nPORT=3000\nNODE_ENV="production"`)}
                    className="flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                  >
                    {copiedCode === 'env' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>复制配置模板</span>
                  </button>
                </div>
                <p className="text-zinc-400 text-xs">
                  在服务器项目根目录下创建 <code className="bg-black/50 px-1 py-0.5 rounded text-zinc-200">.env</code> 文件，配置独立密钥（保证仅凭此密钥才可登录中台与门店）：
                </p>
                <div className="p-3 bg-black/60 rounded-lg border border-white/10 font-mono text-xs text-emerald-400 overflow-x-auto">
                  <pre>{`# 华为云生产环境安全密钥配置
ADMIN_SECRET_KEY="hmzxdmdm"              # 中台宣发管理端密钥
STORE_SECRET_KEY="hmzx2026"              # 一线门店端查阅密钥
JWT_SECRET_KEY="hima_jwt_secure_key_2026_x9k2" # 防篡改加密Token密钥
DATA_STORAGE_DIR="/var/data/hima"        # 持久化存储挂载路径
PORT=3000
NODE_ENV="production"`}</pre>
                </div>
              </div>

              {/* Step 3: Docker & Docker Compose Deployment */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white text-sm flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">3</span>
                    <span>Docker 容器化部署 (极速推荐)</span>
                  </h4>
                  <button
                    onClick={() => copySnippet('docker', `# 1. 登录华为云服务器并克隆代码\ngit clone <您的代码仓库URL> hima-platform\ncd hima-platform\n\n# 2. 构建生产镜像\ndocker build -t hima-platform:latest .\n\n# 3. 运行容器并挂载持久化存储卷\nmkdir -p /var/data/hima\ndocker run -d \\\n  --name hima-platform \\\n  --restart always \\\n  -p 3000:3000 \\\n  -v /var/data/hima:/data \\\n  --env-file .env \\\n  hima-platform:latest`)}
                    className="flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                  >
                    {copiedCode === 'docker' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>复制部署指令</span>
                  </button>
                </div>
                <div className="p-3 bg-black/60 rounded-lg border border-white/10 font-mono text-xs text-zinc-300 overflow-x-auto">
                  <pre>{`# 1. 在华为云服务器创建持久化存储目录
mkdir -p /var/data/hima

# 2. 构建生产镜像并启动（自带数据持久化卷挂载）
docker build -t hima-platform:latest .
docker run -d --name hima-app --restart always \\
  -p 3000:3000 \\
  -v /var/data/hima:/app/data \\
  --env-file .env \\
  hima-platform:latest`}</pre>
                </div>
              </div>

              {/* Step 4: Nginx & HTTPS */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white text-sm flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">4</span>
                    <span>Nginx 反向代理与 SSL 证书 (HTTPS 配置)</span>
                  </h4>
                  <button
                    onClick={() => copySnippet('nginx', `server {\n    listen 80;\n    server_name your-domain.com;\n    return 301 https://$host$request_uri;\n}\n\nserver {\n    listen 443 ssl http2;\n    server_name your-domain.com;\n\n    ssl_certificate /etc/nginx/ssl/your-domain.crt;\n    ssl_certificate_key /etc/nginx/ssl/your-domain.key;\n\n    location / {\n        proxy_pass http://127.0.0.1:3000;\n        proxy_http_version 1.1;\n        proxy_set_header Upgrade $http_upgrade;\n        proxy_set_header Connection 'upgrade';\n        proxy_set_header Host $host;\n        proxy_set_header X-Real-IP $remote_addr;\n        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n        proxy_set_header X-Forwarded-Proto $scheme;\n    }\n}`)}
                    className="flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                  >
                    {copiedCode === 'nginx' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>复制 Nginx 配置</span>
                  </button>
                </div>
                <p className="text-zinc-400 text-xs">
                  配合华为云 SSL 证书服务或 Let's Encrypt 免费证书，将公网流量通过 443 端口加密转发到 3000 端口。
                </p>
              </div>

            </div>
          )}

          {/* TAB 3: BACKUP & DATA PERSISTENCE */}
          {activeTab === 'BACKUP_EXPORT' && (
            <div className="space-y-5">
              
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-2">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <Database className="w-4 h-4 text-emerald-400" />
                  <span>后置存储架构与防丢失保障</span>
                </h4>
                <p className="text-zinc-300 text-xs leading-relaxed">
                  系统采用双重持久化存储架构：
                  <br />• <strong>运行时原子持久化：</strong>所有政策创建、编辑、下架、删除操作均即时落盘至服务器 <code className="bg-black/40 px-1.5 py-0.5 rounded text-emerald-400">/data/db.json</code> 文件，服务重启或容器漂移数据不丢失。
                  <br />• <strong>离线灾备与云存储：</strong>支持将全量政策库、答疑库及操作审计日志一键打包导出为 JSON 备份，可定期归档至华为云 <strong>OBS (对象存储服务)</strong>。
                </p>
              </div>

              {/* Export Box */}
              <div className="p-5 rounded-xl bg-[#16181F] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="font-bold text-white text-sm">一键导出系统全量灾备快照</div>
                  <p className="text-xs text-zinc-400">
                    包含全量在售政策、各版本修订链条、一线门店问答及操作人审计日志
                  </p>
                </div>
                <button
                  onClick={handleExportBackup}
                  disabled={isExporting}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
                >
                  <Download className={`w-4 h-4 ${isExporting ? 'animate-bounce' : ''}`} />
                  <span>{isExporting ? '正在生成备份...' : '立即导出备份文件'}</span>
                </button>
              </div>

              {/* Cron Backup Command on Huawei Cloud */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs">华为云定时自动归档至 OBS 脚本 (建议加入 crontab)</span>
                  <button
                    onClick={() => copySnippet('cron', `0 2 * * * cp /var/data/hima/db.json /var/backups/hima_db_\$(date +\\%Y\\%m\\%d).json`)}
                    className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCode === 'cron' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>复制定时备份脚本</span>
                  </button>
                </div>
                <div className="p-2.5 bg-black/60 rounded font-mono text-[11px] text-zinc-300">
                  0 2 * * * cp /var/data/hima/db.json /var/backups/hima_db_$(date +\%Y\%m\%d).json
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-[#0F1116] flex items-center justify-between text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-blue-400" />
            <span>当前密钥鉴权通道已开启，所有 API 均受 Bearer 签名校验保护</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition-colors cursor-pointer"
          >
            关闭窗口
          </button>
        </div>

      </div>
    </div>
  );
};
