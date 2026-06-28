import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const THRESHOLD = 24;
const defaultPath = path.resolve(__dirname, '../assets/oracle/oracle-portrait-ui.png');
const targetPath = path.resolve(process.cwd(), process.argv[2] ?? defaultPath);

function readPngColorType(buffer) {
  if (!buffer.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) {
    return null;
  }

  let offset = 8;
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.slice(offset + 4, offset + 8).toString('ascii');
    if (type === 'IHDR') {
      return buffer[offset + 17];
    }
    offset += 12 + length;
  }

  return null;
}

function validateOutput(originalBuffer, outputBuffer) {
  const errors = [];

  if (!outputBuffer.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) {
    errors.push('output is not a PNG (missing 89 50 4E 47 signature)');
  }

  const colorType = readPngColorType(outputBuffer);
  if (colorType !== 6) {
    errors.push(`expected PNG colorType 6 (RGBA), got ${colorType ?? 'unknown'}`);
  }

  if (outputBuffer.equals(originalBuffer)) {
    errors.push('output bytes are identical to input');
  }

  return errors;
}

async function keyOraclePortrait() {
  if (!fs.existsSync(targetPath)) {
    throw new Error(`missing input file: ${targetPath}`);
  }

  const originalBuffer = fs.readFileSync(targetPath);
  const { data, info } = await sharp(originalBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = Buffer.from(data);
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    pixels[i + 3] = r <= THRESHOLD && g <= THRESHOLD && b <= THRESHOLD ? 0 : 255;
  }

  const outputBuffer = await sharp(pixels, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4,
    },
  })
    .png()
    .toBuffer();

  const errors = validateOutput(originalBuffer, outputBuffer);
  if (errors.length > 0) {
    throw new Error(`validation failed:\n- ${errors.join('\n- ')}`);
  }

  fs.writeFileSync(targetPath, outputBuffer);

  console.log(
    [
      `converted ${targetPath}`,
      `size ${info.width}x${info.height}`,
      `threshold <= ${THRESHOLD}`,
      `bytes ${originalBuffer.length} -> ${outputBuffer.length}`,
      `colorType ${readPngColorType(outputBuffer)} (RGBA)`,
    ].join('\n'),
  );
}

keyOraclePortrait().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
