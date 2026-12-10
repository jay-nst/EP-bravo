// scripts/prepare-pulse-images.mjs
// 남포 등 북한 조선소 전후 영상(S3 원본, 약 8MB PNG)을 발표용으로 자르고 줄인다.
// 실행: node scripts/prepare-pulse-images.mjs
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const S3 = 'https://earthpaper.s3.ap-northeast-2.amazonaws.com/post/v2/editor/48';
// 제목 띠 높이(원본 px). 원본 높이가 1707·1423 으로 달라도 띠는 늘 0~206행이라 비율 대신 고정값을 쓴다
const HEADER_PX = 207;
const OUT = 'public/pulse';

const IMAGES = [
  ['nampo-before', 'en-20250425-north-korea-nampo-port-and-nampo-shipyard.png'],
  ['nampo-after', 'en-20260430-north-korea-nampo-port-and-nampo-shipyard.png'],
  ['sinpo-before', 'en-20230907-north-korea-sinpo.png'],
  ['sinpo-after', 'en-20260402-north-korea-sinpo.png'],
  ['mayang-before', 'en-20231110-north-korea-mayang-do-naval-base.png'],
  ['mayang-after', 'en-20260402-north-korea-mayang-do-naval-base.png'],
  ['chongjin-before', 'en-20250523-north-korea-chongjin-shipyard.png'],
  ['chongjin-after', 'en-20260430-north-korea-chongjin-shipyard.png'],
  ['rajin-before', 'en-20250612-north-korea-rajin-port-satellite-imagery.png'],
  ['rajin-after', 'en-20260405-north-korea-rajin-port-satellite-imagery.png'],
];

await mkdir(OUT, { recursive: true });
for (const [name, file] of IMAGES) {
  const res = await fetch(`${S3}/${file}`);
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const meta = await sharp(buf).metadata();
  const top = HEADER_PX;
  const out = await sharp(buf)
    .extract({ left: 0, top, width: meta.width, height: meta.height - top })
    .resize({ width: 1600 })
    .webp({ quality: 80 })
    .toBuffer();
  const outMeta = await sharp(out).metadata();
  await writeFile(`${OUT}/${name}.webp`, out);
  console.log(name, `${outMeta.width}x${outMeta.height}`, `${Math.round(out.length / 1024)}KB`);
}
