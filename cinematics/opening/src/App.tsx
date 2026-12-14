import { useCallback, useEffect, useRef, useState } from 'react';
import { AppRunner } from './engine/AppRunner';
import { SECTIONS, SHOTS } from './engine/TimelineData';
import { DURATION, fmtTime } from './engine/util';

interface HudState { t: number; shot: string; section: string; sectionId: number; lyric: string; playing: boolean }

const SECTION_COLORS = ['#38a8ff', '#2fe0a0', '#f0b43a', '#ff6a3a', '#ffcc33', '#9ac8ff', '#ff4a6a', '#ff7a2a', '#ffd24a', '#c9a8ff'];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const runner = useRef<AppRunner | null>(null);
  const lastHud = useRef(0);
  const [status, setStatus] = useState('Đang khởi tạo engine…');
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [subs, setSubs] = useState(true);
  const [recording, setRecording] = useState(false);
  const [hud, setHud] = useState<HudState>({ t: 0, shot: SHOTS[0].name, section: SECTIONS[0].name, sectionId: 1, lyric: '', playing: false });

  const params = new URLSearchParams(window.location.search);
  const isEmbed = params.get('embed') === '1';
  const autoPlay = params.get('autoplay') === '1';

  useEffect(() => {
    const r = new AppRunner(canvasRef.current!);
    runner.current = r;
    let dead = false;
    r.onFrame = (info, t, playing) => {
      const now = performance.now();
      if (now - lastHud.current < 80 && playing) return;
      lastHud.current = now;
      setHud({ t, shot: info.shot.name, section: info.section.name, sectionId: info.section.id, lyric: info.lyric?.text ?? '', playing });
    };
    r.onEnd = () => {
      setHud((h) => ({ ...h, playing: false }));
      if (isEmbed) {
        try { window.parent?.postMessage({ type: 'vovinam_cinematic_ended', id: 'opening' }, '*'); } catch {}
      }
    };
    r.init(setStatus).then(() => {
      if (dead) return;
      setReady(true);
      setStatus('Sẵn sàng');
      if (autoPlay) {
        setStarted(true);
        r.play().then(() => { if (!dead) setHud((h) => ({ ...h, playing: r.playing })); });
      }
    });
    // API cho Remotion / render từng frame
    (window as any).VovinamOpening = {
      duration: DURATION, fps: 60,
      renderAt: (t: number) => r.renderAt(t),
      seek: (t: number) => r.seek(t), play: () => r.play(), pause: () => r.pause(),
      canvas: canvasRef.current,
    };
    return () => { dead = true; r.destroy(); };
  }, []);

  const toggle = useCallback(async () => {
    const r = runner.current;
    if (!r || !ready) return;
    setStarted(true);
    await r.toggle();
    setHud((h) => ({ ...h, playing: r.playing }));
  }, [ready]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const r = runner.current;
      if (!r) return;
      if (e.code === 'Space') { e.preventDefault(); toggle(); }
      if (e.code === 'ArrowRight') r.seek(r.t + 5);
      if (e.code === 'ArrowLeft') r.seek(r.t - 5);
      if (e.key === 'Escape' && isEmbed) {
        try { window.parent?.postMessage({ type: 'vovinam_cinematic_skip', id: 'opening' }, '*'); } catch {}
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, isEmbed]);

  const fullscreen = () => { wrapRef.current?.requestFullscreen?.(); };
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) { await runner.current?.loadUserAudio(f); setStatus(`Đã nạp nhạc: ${f.name}`); }
  };
  const rec = async () => {
    const r = runner.current!;
    if (r.recording) { r.stopRecording(); setRecording(false); return; }
    setRecording(true); setStarted(true);
    await r.startRecording();
  };

  return (
    <div className={isEmbed ? 'flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-black text-slate-200 select-none' : 'flex min-h-screen flex-col items-center bg-[#05060c] text-slate-200 select-none'}>
      {!isEmbed && (
      <header className="flex w-full max-w-[1500px] items-center justify-between px-4 py-3">
        <div>
          <h1 className="text-lg font-bold tracking-wide text-amber-300 md:text-xl">VOVINAM: HUYẾT CHIẾN GIA TỘC — HỒI I</h1>
          <p className="text-xs text-slate-400">OPENING • 03:28 • Canvas 2D 1920×1080 • Deterministic timeline theo audio.currentTime</p>
        </div>
        <div className="hidden text-right text-xs text-slate-400 md:block">
          <div>Space: Play/Pause • ←/→: ±5s</div>
          <div className="text-emerald-400">{status}</div>
        </div>
      </header>
      )}

      <div
        ref={wrapRef}
        className={isEmbed ? 'relative bg-black' : 'relative w-full max-w-[1500px] bg-black shadow-[0_0_60px_rgba(255,180,60,0.15)]'}
        style={isEmbed ? { aspectRatio: '16 / 9', width: 'min(100vw, calc(100vh * 16 / 9))' } : { aspectRatio: '16 / 9' }}
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" onClick={toggle} />
        {subs && hud.lyric && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[9%] flex justify-center px-6">
            <span className="rounded bg-black/55 px-4 py-1.5 text-center text-base font-semibold text-amber-100 md:text-2xl" style={{ textShadow: '0 0 12px rgba(255,190,60,.7)' }}>
              {hud.lyric}
            </span>
          </div>
        )}
        {!started && (
          <button onClick={toggle} disabled={!ready} className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/70 backdrop-blur-sm transition hover:bg-black/55 disabled:cursor-wait">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-amber-300 bg-amber-400/10 shadow-[0_0_40px_rgba(255,190,60,.5)]">
              {ready ? (
                <svg viewBox="0 0 24 24" className="ml-1 h-12 w-12 fill-amber-300"><path d="M8 5v14l11-7z" /></svg>
              ) : (
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-300 border-t-transparent" />
              )}
            </div>
            <div className="text-xl font-bold tracking-widest text-amber-200">{ready ? 'PHÁT OPENING' : 'ĐANG CHUẨN BỊ'}</div>
            <div className="max-w-md px-4 text-center text-xs text-slate-300">{status}</div>
          </button>
        )}
      </div>

      {/* ============ HUD DEV ============ */}
      {!isEmbed && (
      <div className="w-full max-w-[1500px] space-y-3 px-4 py-4">
        <div className="flex items-center gap-3">
          <button onClick={toggle} disabled={!ready} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400 text-black shadow-lg transition hover:bg-amber-300 disabled:opacity-40" aria-label="Play/Pause">
            {hud.playing ? (
              <svg viewBox="0 0 24 24" className="h-6 w-6 fill-black"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" className="ml-0.5 h-6 w-6 fill-black"><path d="M8 5v14l11-7z" /></svg>
            )}
          </button>
          <div className="w-24 shrink-0 font-mono text-sm text-amber-200">{fmtTime(hud.t)} / 3:28</div>
          <div className="relative flex-1">
            <input
              type="range" min={0} max={DURATION} step={0.01} value={hud.t}
              onChange={(e) => { const v = parseFloat(e.target.value); runner.current?.seek(v); setHud((h) => ({ ...h, t: v })); }}
              className="w-full accent-amber-400"
            />
            <div className="pointer-events-none mt-0.5 flex h-2 w-full overflow-hidden rounded">
              {SECTIONS.map((s, i) => (
                <div key={s.id} style={{ width: `${((s.b - s.a) / DURATION) * 100}%`, background: SECTION_COLORS[i], opacity: hud.sectionId === s.id ? 1 : 0.35 }} className="border-r border-black/60" />
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-2">
            <div className="text-[11px] uppercase tracking-widest text-slate-400">Phân đoạn {hud.sectionId}/10</div>
            <div className="font-semibold text-amber-300">{hud.section}</div>
            <div className="text-sm text-slate-300">🎬 {hud.shot}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
              <input type="checkbox" checked={subs} onChange={(e) => setSubs(e.target.checked)} className="accent-amber-400" /> Phụ đề lời
            </label>
            <label className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-3 py-2 hover:bg-white/10">
              🎵 Nạp nhạc Opening
              <input type="file" accept="audio/*" className="hidden" onChange={onFile} />
            </label>
            <button onClick={fullscreen} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 hover:bg-white/10">⛶ Toàn màn hình</button>
            <button onClick={rec} className={`rounded-lg border px-3 py-2 ${recording ? 'border-red-400 bg-red-500/20 text-red-300' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}>
              {recording ? '■ Dừng & tải WebM' : '● Xuất WebM'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SECTIONS.map((s, i) => (
            <button key={s.id} onClick={() => runner.current?.seek(s.a)} className="rounded-md border px-2.5 py-1 text-xs transition hover:brightness-125" style={{ borderColor: SECTION_COLORS[i], background: hud.sectionId === s.id ? SECTION_COLORS[i] + '55' : 'transparent' }}>
              {fmtTime(s.a)} · {s.name}
            </button>
          ))}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Đặt bản nhạc thật tại <code className="text-slate-300">public/audio/opening.mp3</code> (hoặc dùng nút “Nạp nhạc Opening”) – nếu chưa có, engine tự tổng hợp nhạc demo trống trận • nhị hồ • sáo dài 3:28 với cú dập trống cuối đúng 3:27.
          API render từng frame: <code className="text-slate-300">window.VovinamOpening.renderAt(t)</code> (thêm <code className="text-slate-300">?det</code> để kick lấy từ lưới nhịp 0.8s thay vì AnalyserNode).
        </p>
      </div>
      )}
    </div>
  );
}
