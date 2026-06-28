import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets/avatars');
const RAW_DIR = path.join(OUT_DIR, 'raw');

const BG = { r: 8, g: 8, b: 8 };
const WHITE_THRESHOLD = 240;
const CROP_RATIO = 0.88;
const OUTPUT_SIZE = 192;

const SOURCES = [
  { role: 'farmer', raw: 'farmer.png' },
  { role: 'scholar', raw: 'scholar.png' },
  { role: 'ruler', raw: 'ruler.png' },
  { role: 'merchant', raw: 'merchant.png' },
  { role: 'priest', raw: 'priest.png' },
];

function flattenNearWhite(pixels) {
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    if (r > WHITE_THRESHOLD && g > WHITE_THRESHOLD && b > WHITE_THRESHOLD) {
      pixels[i] = BG.r;
      pixels[i + 1] = BG.g;
      pixels[i + 2] = BG.b;
      pixels[i + 3] = 255;
    }
  }
}

function centerCropRect(width, height, ratio) {
  const side = Math.round(Math.min(width, height) * ratio);
  const left = Math.floor((width - side) / 2);
  const top = Math.floor((height - side) / 2);
  return { left, top, width: side, height: side };
}

async function processAvatar({ role, raw }) {
  const inputPath = path.join(RAW_DIR, raw);
  if (!fs.existsSync(inputPath)) {
    throw new Error(`missing raw source: ${inputPath}`);
  }

  const original = fs.readFileSync(inputPath);
  const meta = await sharp(original).metadata();
  const crop = centerCropRect(meta.width, meta.height, CROP_RATIO);

  const { data, info } = await sharp(original)
    .extract(crop)
    .resize(OUTPUT_SIZE, OUTPUT_SIZE)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = Buffer.from(data);
  flattenNearWhite(pixels);

  const outputPath = path.join(OUT_DIR, `avatar-${role}.png`);
  await sharp(pixels, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4,
    },
  })
    .png()
    .toFile(outputPath);

  return {
    role,
    outputPath,
    size: `${info.width}x${info.height}`,
    crop: `${crop.width}x${crop.height} from ${meta.width}x${meta.height}`,
  };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  if (!fs.existsSync(RAW_DIR)) {
    throw new Error(
      `missing ${RAW_DIR} — place farmer.png, scholar.png, ruler.png, merchant.png, priest.png there`,
    );
  }

  const results = [];
  for (const source of SOURCES) {
    results.push(await processAvatar(source));
  }

  for (const result of results) {
    console.log(
      [
        `avatar-${result.role}.png`,
        result.size,
        `crop ${result.crop}`,
        result.outputPath,
      ].join(' | '),
    );
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
