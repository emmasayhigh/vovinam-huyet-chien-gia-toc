/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * scripts/export-cinematics.js
 *
 * Xuất 2 video Opening Hồi I (3:28) & Ending Kết Hồi I (4:03) ra MP4 720p30
 * đã ghép sẵn nhạc MP3 & phụ đề tiếng Việt, chạy mượt 100% trên mọi máy yếu.
 *
 * Usage:
 *   node scripts/export-cinematics.js [--only=opening|ending] [--fps=30]
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'cinematics');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.webp': 'image/webp'
};

function findFfmpeg() {
  const candidates = [];
  try {
    const out = execFileSync('where.exe', ['ffmpeg'], { encoding: 'utf8' }).trim().split(/\r?\n/);
    candidates.push(...out);
  } catch (_) {}
  try {
    const pyOut = execFileSync('python', ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' }).trim();
    if (pyOut) candidates.push(pyOut);
  } catch (_) {}
  candidates.push('C:\\Users\\ASUS\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\site-packages\\imageio_ffmpeg\\binaries\\ffmpeg-win-x86_64-v9.0.2.exe');
  for (const bin of candidates) {
    if (!bin || !fs.existsSync(bin)) continue;
    try {
      execFileSync(bin, ['-version'], { stdio: 'ignore' });
      return bin;
    } catch (_) {}
  }
  throw new Error('No working ffmpeg binary found.');
}

function startStaticServer() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(full).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function launchBrowser() {
  const gpuArgs = [
    '--use-gl=angle',
    '--use-angle=d3d11',
    '--enable-gpu-rasterization',
    '--enable-accelerated-2d-canvas',
    '--ignore-gpu-blocklist'
  ];
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({ headless: true, args: gpuArgs, ...(channel ? { channel } : {}) });
    } catch (_) {}
  }
  throw new Error('Could not launch Chromium/Chrome/Edge via Playwright.');
}

function pickVideoEncoder(ffmpegBin) {
  if (process.argv.includes('--cpu')) {
    return { name: 'CPU (libx264)', args: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22'] };
  }
  const candidates = [
    { name: 'GPU (h264_nvenc)', args: ['-c:v', 'h264_nvenc', '-preset', 'p4', '-rc', 'vbr', '-cq', '23', '-b:v', '0'] },
    { name: 'GPU (h264_qsv)', args: ['-c:v', 'h264_qsv', '-b:v', '2500k', '-maxrate', '3800k', '-bufsize', '6M'] },
    { name: 'GPU (h264_mf)', args: ['-c:v', 'h264_mf', '-b:v', '6M'] },
  ];
  for (const c of candidates) {
    try {
      execFileSync(ffmpegBin, ['-y', '-f', 'lavfi', '-i', 'color=c=black:s=320x240:d=0.1', ...c.args, '-pix_fmt', 'yuv420p', '-f', 'null', '-'], { stdio: 'ignore' });
      return c;
    } catch (_) {}
  }
  return { name: 'CPU (libx264)', args: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22'] };
}

function spawnFfmpeg({ fps, audioPath, outPath }) {
  const ffmpegBin = findFfmpeg();
  const encoder = pickVideoEncoder(ffmpegBin);
  const tmpOut = outPath + '.tmp.mp4';
  if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
  console.log(`  [ffmpeg] encoder = ${encoder.name}`);
  const args = [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(fps),
    '-i', '-',
    '-i', audioPath,
    ...encoder.args,
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '160k',
    '-shortest',
    '-movflags', '+faststart',
    tmpOut
  ];
  const proc = spawn(ffmpegBin, args, { stdio: ['pipe', 'ignore', 'pipe'] });
  proc.stdin.on('error', () => {});
  let stderr = '';
  proc.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
    if (stderr.length > 8000) stderr = stderr.slice(-8000);
  });
  const exitPromise = new Promise((resolve, reject) => {
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`ffmpeg exited with code ${code}:\n${stderr}`));
      } else {
        fs.renameSync(tmpOut, outPath);
        resolve();
      }
    });
  });
  return { proc, exitPromise };
}

async function writeFrame(stdin, buf) {
  if (!stdin.write(buf)) {
    await new Promise((resolve) => stdin.once('drain', resolve));
  }
}

async function exportCinematic({ browser, port, id, pageUrl, readyExpr, durationSec, fps, audioPath, outPath, mode }) {
  console.log(`\n🎬 Exporting [${id}] -> ${path.relative(ROOT, outPath)} (${durationSec}s @ ${fps}fps = ${Math.round(durationSec * fps)} frames)`);
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}${pageUrl}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(readyExpr, { timeout: 15000 });

  await page.evaluate(() => {
    const ec = document.createElement('canvas');
    ec.width = 1280;
    ec.height = 720;
    window.__exportCanvas = ec;
    window.__exportCtx = ec.getContext('2d', { alpha: false });
  });

  const { proc, exitPromise } = spawnFfmpeg({ fps, audioPath, outPath });
  const totalFrames = Math.round(durationSec * fps);
  const batchSize = 10;
  const tStart = Date.now();

  for (let startIdx = 0; startIdx < totalFrames; startIdx += batchSize) {
    const endIdx = Math.min(totalFrames, startIdx + batchSize);
    const b64Frames = await page.evaluate(({ s, e, f, m }) => {
      const ec = window.__exportCanvas;
      const ectx = window.__exportCtx;
      const out = [];
      for (let i = s; i < e; i++) {
        const t = i / f;
        if (m === 'opening') {
          const info = window.VovinamOpening.renderAt(t);
          ectx.drawImage(window.VovinamOpening.canvas, 0, 0, 1280, 720);
          const lyric = info && info.lyric && info.lyric.text ? String(info.lyric.text) : '';
          if (lyric) {
            ectx.save();
            ectx.font = '600 22px "Segoe UI", system-ui, sans-serif';
            ectx.textAlign = 'center';
            ectx.textBaseline = 'middle';
            const tw = ectx.measureText(lyric).width;
            const px = 640, py = 720 * 0.90;
            const bw = Math.min(1180, tw + 34), bh = 38;
            ectx.fillStyle = 'rgba(0, 0, 0, 0.58)';
            ectx.beginPath();
            if (ectx.roundRect) ectx.roundRect(px - bw / 2, py - bh / 2, bw, bh, 6);
            else ectx.rect(px - bw / 2, py - bh / 2, bw, bh);
            ectx.fill();
            ectx.shadowColor = 'rgba(255, 190, 60, 0.72)';
            ectx.shadowBlur = 12;
            ectx.fillStyle = '#fef3c7';
            ectx.fillText(lyric, px, py);
            ectx.restore();
          }
        } else {
          const ph = t * 2.2;
          const kick = Math.exp(-(((t % 0.8) + 0.8) % 0.8) * 5.0);
          const levels = {
            low: 0.25 + 0.45 * kick,
            mid: 0.28 + 0.22 * (0.5 + 0.5 * Math.sin(ph)),
            high: 0.18 + 0.16 * (0.5 + 0.5 * Math.cos(ph * 1.7)),
            rms: 0.28 + 0.24 * kick
          };
          window.__vovinam.rend.render(t, levels);
          ectx.drawImage(window.__vovinam.rend.canvas, 0, 0, 1280, 720);
        }
        out.push(ec.toDataURL('image/jpeg', 0.91).split(',')[1]);
      }
      return out;
    }, { s: startIdx, e: endIdx, f: fps, m: mode });

    for (const b64 of b64Frames) {
      await writeFrame(proc.stdin, Buffer.from(b64, 'base64'));
    }

    if (endIdx % 300 === 0 || endIdx === totalFrames) {
      const pct = ((endIdx / totalFrames) * 100).toFixed(1);
      const elapsed = ((Date.now() - tStart) / 1000).toFixed(1);
      console.log(`  [${id}] ${endIdx}/${totalFrames} (${pct}%) — ${elapsed}s`);
    }
  }

  proc.stdin.end();
  await exitPromise;
  await page.close();

  const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
  console.log(`✅ Done [${id}]: ${sizeMb} MB (${errors.length} page errors)`);
  if (errors.length) console.warn(`  Warnings (${id}):`, errors);
}

(async () => {
  const args = process.argv.slice(2);
  const onlyArg = args.find((a) => a.startsWith('--only='));
  const fpsArg = args.find((a) => a.startsWith('--fps='));
  const only = onlyArg ? onlyArg.split('=')[1] : 'all';
  const fps = fpsArg ? Math.max(15, Math.min(60, parseInt(fpsArg.split('=')[1], 10) || 30)) : 30;

  const { server, port } = await startStaticServer();
  const browser = await launchBrowser();

  try {
    if (only === 'all' || only === 'opening') {
      await exportCinematic({
        browser,
        port,
        id: 'opening',
        mode: 'opening',
        pageUrl: '/assets/cinematics/opening.html?embed=1&det',
        readyExpr: () => !!(window.VovinamOpening && window.skeletalRenderer && window.STYLE_DEFS && window.STYLE_DEFS.boss_vinhtam),
        durationSec: 208,
        fps,
        audioPath: path.join(OUT_DIR, 'audio', 'opening.mp3'),
        outPath: path.join(OUT_DIR, 'opening.mp4')
      });
    }
    if (only === 'all' || only === 'ending') {
      await exportCinematic({
        browser,
        port,
        id: 'ending',
        mode: 'ending',
        pageUrl: '/assets/cinematics/ending.html?embed=1',
        readyExpr: () => !!(window.__vovinam && window.__vovinam.rend && window.skeletalRenderer && window.STYLE_DEFS && window.STYLE_DEFS.boss_vinhtam),
        durationSec: 243,
        fps,
        audioPath: path.join(OUT_DIR, 'audio', 'ending.mp3'),
        outPath: path.join(OUT_DIR, 'ending.mp4')
      });
    }
  } finally {
    await browser.close();
    server.close();
  }
})();
