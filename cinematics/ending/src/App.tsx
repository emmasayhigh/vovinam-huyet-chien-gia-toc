import { useCallback, useEffect, useRef, useState } from 'react';
import { Renderer, CHAPTERS } from './engine/timeline';
import { AudioController, DURATION } from './engine/audio';
import { W, H } from './engine/util';

const fmt = (t: number) => {
  t = Math.max(0, t);
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rendRef = useRef<Renderer | null>(null);
  const audioRef = useRef<AudioController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [vol, setVol] = useState(0.8);
  const [srcLabel, setSrcLabel] = useState('Nhạc tổng hợp (đàn tranh · nhị hồ · sáo trúc)');
  const [hud, setHud] = useState(true);
  const [ended, setEnded] = useState(false);
  const hudTimer = useRef<any>(null);
  const scrubbing = useRef(false);
  const postedEndRef = useRef(false);
  const params = new URLSearchParams(window.location.search);
  const isEmbed = params.get('embed') === '1';
  const autoPlay = params.get('autoplay') === '1';

  // khởi tạo engine
  useEffect(() => {
    const canvas = canvasRef.current!;
    const rend = new Renderer(canvas);
    rend.setQuality(1);
    const audio = new AudioController();
    rendRef.current = rend;
    audioRef.current = audio;
    (window as any).__vovinam = { seek: (t: number) => audio.seek(t), audio, rend };
    const q0 = new URLSearchParams(location.search).get('t');
    if (q0) audio.seek(parseFloat(q0));
    let dead = false;
    audio.tryDefault().then((ok) => {
      if (dead) return;
      if (ok) setSrcLabel('Bản nhạc Ending (audio/ending.mp3)');
      if (autoPlay) {
        setStarted(true);
        audio.play().then(() => { if (!dead) setPlaying(true); });
      }
    });

    let raf = 0, last = 0, slow = 0, uiT = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const t = audio.time;
      const interval = audio.playing || scrubbing.current ? 0 : 50;
      if (now - last < interval) return;
      const t0 = performance.now();
      rend.render(t, audio.levels());
      const cost = performance.now() - t0;
      last = now;
      // tự hạ độ phân giải nếu máy yếu
      rend.frameCost = rend.frameCost * 0.95 + cost * 0.05;
      if (audio.playing && rend.frameCost > 30 && rend.q > 0.7) { slow++; if (slow > 40) { rend.setQuality(rend.q - 0.2); slow = 0; } } else slow = 0;
      if (now - uiT > 120) {
        uiT = now;
        if (!scrubbing.current) setTime(t);
        if (audio.playing && t >= DURATION - 0.05) {
          audio.pause();
          setPlaying(false);
          setEnded(true);
          if (isEmbed && !postedEndRef.current) {
            postedEndRef.current = true;
            try { window.parent?.postMessage({ type: 'vovinam_cinematic_ended', id: 'ending' }, '*'); } catch {}
          }
        }
        if (audio.mode === 'file' && audio.playing && audio.el.ended && t >= DURATION - 0.05) setPlaying(false);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => { dead = true; cancelAnimationFrame(raf); audio.pause(); };
  }, []);

  const wake = useCallback(() => {
    setHud(true);
    clearTimeout(hudTimer.current);
    hudTimer.current = setTimeout(() => setHud(false), 3200);
  }, []);

  const toggle = useCallback(async () => {
    const a = audioRef.current!;
    setStarted(true);
    setEnded(false);
    if (a.playing) { a.pause(); setPlaying(false); }
    else { await a.play(); setPlaying(true); }
    wake();
  }, [wake]);

  const seek = (t: number) => { audioRef.current!.seek(t); setTime(t); setEnded(false); };

  const onFile = (f?: File | null) => {
    if (!f) return;
    const a = audioRef.current!;
    const url = URL.createObjectURL(f);
    a.useFile(url, f.name);
    setSrcLabel(`Bản nhạc: ${f.name}`);
    setPlaying(false);
    setTime(0);
  };

  const fullscreen = () => {
    const el = wrapRef.current!;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') { e.preventDefault(); toggle(); }
      else if (e.code === 'ArrowRight') seek(Math.min(DURATION, audioRef.current!.time + 5));
      else if (e.code === 'ArrowLeft') seek(Math.max(0, audioRef.current!.time - 5));
      else if (e.key === 'f' || e.key === 'F') fullscreen();
      else if (e.key === 'Escape' && isEmbed) {
        try { window.parent?.postMessage({ type: 'vovinam_cinematic_skip', id: 'ending' }, '*'); } catch {}
      }
      wake();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, wake, isEmbed]);

  const showHud = hud || !playing;

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-black text-slate-200" onMouseMove={wake} onTouchStart={wake}>
      <div ref={wrapRef} className="relative bg-black" style={{ aspectRatio: `${W} / ${H}`, width: 'min(100vw, calc(100vh * 16 / 9))' }}>
        <canvas ref={canvasRef} className="block h-full w-full" onClick={toggle} />

        {!started && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[radial-gradient(ellipse_at_center,rgba(11,16,32,0.78),rgba(2,3,8,0.96))] px-6 text-center">
            <p className="text-xs tracking-[0.5em] text-amber-300/80">ENDING · KẾT HỒI I · 04:03</p>
            <h1 className="font-serif text-3xl font-semibold tracking-[0.12em] text-amber-300 drop-shadow-[0_0_18px_rgba(251,191,36,0.35)] sm:text-5xl">VOVINAM</h1>
            <h2 className="font-serif text-xl tracking-[0.22em] text-slate-200 sm:text-3xl">HUYẾT CHIẾN GIA TỘC</h2>
            <p className="max-w-xl text-sm italic text-slate-400">Sau trận quyết đấu cuối cùng — Vinh Tâm Đại Báo Thù. Trăng tàn trên sân vắng, hồi thứ nhất khép lại… mà chuyện chưa yên.</p>
            <button onClick={toggle} className="mt-2 rounded-full border border-amber-300/60 bg-amber-300/10 px-8 py-3 text-sm tracking-[0.3em] text-amber-200 transition hover:bg-amber-300/25">▶ PHÁT PHIM</button>
            {!isEmbed && (
            <div className="flex flex-col items-center gap-2 text-xs text-slate-400">
              <button onClick={() => fileRef.current?.click()} className="rounded-md border border-slate-600/70 px-4 py-2 transition hover:border-slate-300 hover:text-slate-100">Nạp file nhạc Ending (mp3 / ogg / wav)…</button>
              <span>Nguồn nhạc: {srcLabel}</span>
              <span className="text-slate-500">Đặt file vào <code>public/audio/ending.mp3</code> để tự động đồng bộ. Phím: Space · ←/→ ±5s · F toàn màn hình</span>
            </div>
            )}
          </div>
        )}

        {ended && (
          <div className="absolute inset-x-0 bottom-24 flex justify-center">
            <button onClick={() => { seek(0); toggle(); }} className="rounded-full border border-slate-500/60 bg-black/50 px-6 py-2 text-xs tracking-[0.3em] text-slate-300 hover:text-white">↻ XEM LẠI</button>
          </div>
        )}

        {started && (
          <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-4 pb-3 pt-10 transition-opacity duration-500 ${showHud ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
            <div className="relative">
              <input
                type="range" min={0} max={DURATION} step={0.1} value={time}
                onMouseDown={() => (scrubbing.current = true)} onTouchStart={() => (scrubbing.current = true)}
                onChange={(e) => seek(parseFloat(e.target.value))}
                onMouseUp={() => (scrubbing.current = false)} onTouchEnd={() => (scrubbing.current = false)}
                className="h-1 w-full cursor-pointer accent-amber-300"
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1">
                {CHAPTERS.slice(1).map((c) => (
                  <span key={c.id} className="absolute top-[-2px] h-2 w-px bg-slate-300/50" style={{ left: `${(c.t / DURATION) * 100}%` }} />
                ))}
              </div>
            </div>
            <div className="mt-2 flex items-center gap-4 text-xs">
              <button onClick={toggle} className="w-8 text-lg text-amber-200 hover:text-amber-100" aria-label="play/pause">{playing ? '❚❚' : '▶'}</button>
              <span className="tabular-nums text-slate-300">{fmt(time)} / {fmt(DURATION)}</span>
              <span className="hidden truncate text-slate-500 sm:inline">{srcLabel}</span>
              <span className="flex-1" />
              {!isEmbed && (
                <button onClick={() => fileRef.current?.click()} className="text-slate-400 hover:text-slate-100">♫ Nạp nhạc</button>
              )}
              <label className="flex items-center gap-2 text-slate-400">🔊
                <input type="range" min={0} max={1} step={0.01} value={vol} onChange={(e) => { const v = parseFloat(e.target.value); setVol(v); audioRef.current?.setVolume(v); }} className="h-1 w-20 accent-amber-300" />
              </label>
              <button onClick={fullscreen} className="text-slate-400 hover:text-slate-100">⛶</button>
            </div>
          </div>
        )}
        <input ref={fileRef} type="file" accept="audio/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
    </div>
  );
}
