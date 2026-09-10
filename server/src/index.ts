import './env.js';
import express from 'express';
import cors from 'cors';
import oracleRouter from './routes/oracle.js';
import cycleRouter from './routes/cycle.js';
import recommendRouter from './routes/recommend.js';
import { errorHandler } from './middleware/errorHandler.js';
import {
  checkModelAvailability,
  getDeepSeekApiKey,
  getDeepSeekModel,
} from './llm/deepseek.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

let modelCheckResult: Awaited<ReturnType<typeof checkModelAvailability>> | null =
  null;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    model: getDeepSeekModel(),
    modelCheck: modelCheckResult,
    hasApiKey: Boolean(process.env.DEEPSEEK_API_KEY),
  });
});

app.use('/api/oracle', oracleRouter);
app.use('/api/cycle', cycleRouter);
app.use('/api/recommend', recommendRouter);

app.use(errorHandler);

async function start() {
  try {
    getDeepSeekApiKey();
  } catch (err) {
    console.error(
      '[启动失败]',
      err instanceof Error ? err.message : err,
      '\n请复制 server/.env.example 为 server/.env 并填入 DEEPSEEK_API_KEY',
    );
    process.exit(1);
  }

  // Render 健康检查打 /api/health；必须先 listen，模型探测放到后台
  app.listen(PORT, () => {
    console.log(`[Oracle Server] http://localhost:${PORT}`);
    console.log(`[Health] http://localhost:${PORT}/api/health`);
  });

  console.log('[启动] 正在验证 DeepSeek 模型可用性…');
  void checkModelAvailability().then((result) => {
    modelCheckResult = result;
    if (result.ok) {
      console.log(`[启动] 模型 ${result.model} 可用`);
    } else {
      console.warn(`[警告] 模型 ${result.model} 不可用: ${result.message}`);
      console.warn(
        '[警告] 请确认 DEEPSEEK_MODEL 是否正确（如 deepseek-v4-flash）',
      );
    }
  });
}

start();
