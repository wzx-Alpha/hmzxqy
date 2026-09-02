# 生产级多阶段构建 Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# 安装构建依赖
COPY package*.json ./
RUN npm ci

# 复制源码并执行构建
COPY . .
RUN npm run build

# 生产运行阶段
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
# 仅拷贝生产依赖与构建产物
COPY package*.json ./
RUN npm ci --only=production

COPY --from=builder /app/dist ./dist
# 暴露端口
EXPOSE 3000

# 启动服务
CMD ["node", "dist/server.cjs"]
