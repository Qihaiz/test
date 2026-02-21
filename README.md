# LoL 战绩助手（Web v1）

这是一个可本地运行的网页端 LoL 战绩助手初版，支持通过 Riot ID 查询最近对局并实时预览统计。

## 参考项目与技术栈结论

已参考你提供的 `LeagueAkari` 项目公开信息：

- LeagueAkari 是 **Electron + Vue 3 + TypeScript + electron-vite** 桌面应用架构。
- 使用 **Pinia、Naive UI、MobX、Axios、TypeORM、SQLite** 等工程能力。
- 核心定位是基于 **LCU API** 的客户端工具，而本项目 v1 聚焦 Riot Web API 战绩查询。

本仓库当前实现采用更轻量的前后端分离思路：

- 前端：原生 HTML/CSS/JS（查询表单 + 战绩表格）
- 后端：Node.js 原生 HTTP 服务，代理 Riot API
- 安全：API Key 仅在后端读取，不暴露到浏览器

## 功能

- 输入 Riot ID（`gameName#tagLine`）与地区路由查询
- 查询最近 10 场，展示：
  - 胜率
  - 平均 K/D/A
  - 对局列表（英雄、模式、胜负、KDA、时长）
- `/api/health` 健康检查

## 快速开始

1. 配置环境变量：

```bash
cp .env.example .env
export RIOT_API_KEY="你的 Riot API Key"
```

2. 启动服务：

```bash
npm start
```

3. 浏览器访问：

```text
http://localhost:3000
```

## API

### `GET /api/player`

Query 参数：

- `gameName`（必填）
- `tagLine`（必填）
- `region`（可选，默认 `asia`）

示例：

```text
/api/player?gameName=Faker&tagLine=KR1&region=asia
```

## 检查命令

```bash
npm run check
```
