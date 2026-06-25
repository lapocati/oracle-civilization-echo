import { config } from 'dotenv';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

config({
  path: join(serverRoot, '.env'),
  // 避免终端/Cursor 会话里残留的旧 DEEPSEEK_API_KEY 覆盖 server/.env
  override: true,
});
