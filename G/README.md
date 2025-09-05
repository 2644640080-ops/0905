# 五子棋在线对战

一个支持实时联机对战和单人AI对战的五子棋游戏网站，使用原生WebSocket构建，无需任何外部依赖。

## 功能特点

- 🎮 **实时对战**: 基于 WebSocket 的实时游戏体验
- 🤖 **AI对战**: 智能AI对手，支持三种难度等级
- 🏠 **房间系统**: 创建和加入游戏房间
- 👥 **多人支持**: 同时支持多个房间和玩家
- 📱 **响应式设计**: 兼容手机、平板和桌面设备
- 🎨 **现代UI**: 使用 Tailwind CSS 的美观界面
- ⚡ **零依赖**: 使用Node.js原生模块，无需安装任何依赖包
- 🎲 **离线游戏**: 单人模式无需网络连接

## 游戏模式

### 联机对战
- 黑棋先手
- 与全世界玩家实时对战
- 在 15x15 的棋盘上下棋
- 率先在横向、纵向或斜向连成五子的一方获胜

### 单机AI对战
- 玩家是黑棋，先手
- AI是白棋，后手
- 三种难度选择：
  - **简单**: 适合新手，算法深度2层
  - **中等**: 有一定挑战，算法深度3层
  - **困难**: 高手对决，算法深度4层
- 使用Minimax算法 + Alpha-Beta剪枝
- 支持多种棋型识别和评估

## 技术栈

- **后端**: Node.js 原生模块 (http, crypto)
- **前端**: 原生 JavaScript + WebSocket
- **样式**: Tailwind CSS (CDN)
- **部署**: Zeabur

## 本地开发

1. 启动服务器:
```bash
node websocket-server.js
```

2. 打开浏览器访问 `http://localhost:3000`

## 部署到 Zeabur

### 方法1: GitHub自动部署
1. 将代码推送到 GitHub 仓库
2. 在 Zeabur 控制台导入项目
3. 自动部署完成

### 方法2: 直接上传
1. 压缩以下文件:
   - `websocket-server.js`
   - `public/` 文件夹
   - `package.json`
   - `Dockerfile`
2. 在 Zeabur 上传并部署

## 项目结构

```
├── public/
│   ├── index.html           # 主页面
│   ├── game-websocket.js    # 客户端游戏逻辑
│   ├── gomoku-ai.js         # AI对战算法
│   └── single-player.js     # 单人模式逻辑
├── websocket-server.js      # WebSocket 服务器
├── package.json            # 项目配置
├── Dockerfile             # Docker 配置
└── README.md             # 说明文档
```

## 特色功能

### 实时对战
- 基于WebSocket的双向通信
- 实时同步棋盘状态
- 即时胜负判定

### 房间系统
- 创建自定义房间
- 查看房间列表
- 自动匹配对手

### AI对战系统
- 基于Minimax算法的智能AI
- Alpha-Beta剪枝优化性能
- 多种棋型识别（五连、活四、死四等）
- 三种难度等级适应不同水平玩家
- 位置价值评估和棋型分数系统

### 跨平台支持
- 支持PC、手机、平板
- 自适应屏幕尺寸
- 触摸友好的界面

## 部署要求

- Node.js 16.0+
- 支持WebSocket的浏览器
- 无需数据库
- 无需额外依赖包

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License