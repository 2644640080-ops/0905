FROM node:18-alpine

WORKDIR /app

# 复制package文件
COPY package.json .

# 复制源代码
COPY websocket-server.js .
COPY public/ ./public/

# 暴露端口
EXPOSE 3000

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 启动应用
CMD ["npm", "start"]