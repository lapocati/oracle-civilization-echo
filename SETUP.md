# 本地开发运行

## 前置条件

- Node.js 18+
- DeepSeek API Key（写入 `server/.env`）

## 启动

```bash
# 终端 1 — 后端 (:3001)
cd server
cp .env.example .env   # 填入 DEEPSEEK_API_KEY
npm install
npm run dev

# 终端 2 — 前端 (:5173，/api 代理至后端)
npm install
npm run dev
```

浏览器打开 `http://localhost:5173`。

## 环境变量

| 变量 | 说明 |
|------|------|
| `DEEPSEEK_API_KEY` | DeepSeek 官方 API Key（必填） |
| `PORT` | 后端端口，默认 `3001` |
| `DEEPSEEK_MODEL` | 模型名，默认 `deepseek-chat` |

## 冒烟测试

后端运行中：

```bash
cd server && npm run smoke
```

覆盖 Layer 1 → 2 → 3 与 recommend 卡推荐。

## 单元测试

```bash
npm test
```
