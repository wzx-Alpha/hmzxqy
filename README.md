# 鸿蒙智行内部权益宣告平台

面向内部员工和门店的权益查询、发布与公共答疑平台。系统使用两套通用口令，不对外开放注册。

## 已实现业务边界

- 门店端仅可查看在行/到期归档权益、提交私有问题、查看管理员整理后发布的公共答疑。
- 管理端可直接发布、编辑、下线权益；下线权益和其版本记录永不物理删除。
- 暗补权益在界面中以内部保密信息展示。
- 原始问题、操作日志和阅读次数仅管理端可查。公共答疑不会暴露原始提问人、门店标签或原始问题。
- 所有业务接口均需要有效会话令牌；管理员写操作有额外角色校验、登录限流和审计日志。

## 一次性部署到公网服务器

准备一台已开放 TCP 80/443 的 Linux 云服务器，并将域名的 A 记录指向该服务器公网 IP。服务器需已安装 Docker Engine 与 Docker Compose。

1. 在服务器上克隆本仓库，复制环境文件：

   ```bash
   cp .env.example .env
   ```

2. 编辑 `.env`：填写域名、数据库密码、管理员口令、门店口令和至少 32 位的 JWT 密钥。所有值均应为随机且不复用的生产密钥。

3. 启动服务与 HTTPS 入口：

   ```bash
   docker compose --profile public up -d --build
   ```

4. 等待约一分钟让证书签发完成，访问 `https://你的域名`。Caddy 会自动申请和续期 TLS 证书；PostgreSQL 数据保存在 Docker 命名卷中。

5. 检查服务状态：

   ```bash
   docker compose ps
   curl https://你的域名/api/health
   ```

不要向仓库提交 `.env`，也不要使用示例口令上线。日常更新使用 `git pull` 后运行 `docker compose --profile public up -d --build`；数据库卷不会被重建。

## 本地开发

先启动 PostgreSQL，再设置 `DATABASE_URL` 与三项密钥后运行 `npm run dev`。也可以使用 `docker compose up -d` 启动本地服务，并通过 `http://127.0.0.1:3000` 访问。

## 运行检查

```bash
npm run lint
npm run build
```

数据库表会在应用启动时自动创建，无需手动执行迁移脚本。
