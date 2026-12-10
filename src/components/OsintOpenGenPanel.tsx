/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Film,
  Globe,
  Layers,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wand2,
} from 'lucide-react';
import type { OsintHarvestResult, OsintVideoToolSpec } from '../engines/osint_opengen_suite.ts';
import { FREE_OSINT_OPENGEN_TOOLKIT } from '../engines/osint_opengen_suite.ts';
import { copyTextSafely } from '../utils/clipboard.ts';
import { StatusPulseBadge } from './StatusPulseBadge.tsx';
import { OsintLiveTrendsModule } from './OsintLiveTrendsModule.tsx';

interface OsintOpenGenPanelProps {
  onApplyToOpenGen: (prompt: string, modelId?: string) => void;
  onApplyToTitanCore: (
    seriesName: string,
    visualDescription: string,
    durationSec: number,
    humorStyle?: string
  ) => void;
  onGenerateFreeVideoNow?: (prompt: string, modelId: string) => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | OsintVideoToolSpec['category']; label: string }> = [
  { id: 'all', label: 'Vše (0 Kč)' },
  { id: 'repo_core', label: 'wedikcz/video + Omniframe' },
  { id: 'osint_harvest', label: 'OSINT Extrakce' },
  { id: 'open_weights_video', label: 'Open-Weights Video AI' },
  { id: 'audio_tts_asr', label: 'CZ TTS & WhisperX' },
  { id: 'compositor', label: 'ComfyUI & FFmpeg' },
];

export const OsintOpenGenPanel: React.FC<OsintOpenGenPanelProps> = ({
  onApplyToOpenGen,
  onApplyToTitanCore,
  onGenerateFreeVideoNow,
}) => {
  const [tools, setTools] = useState<OsintVideoToolSpec[]>(FREE_OSINT_OPENGEN_TOOLKIT);
  const [catFilter, setCatFilter] = useState<'all' | OsintVideoToolSpec['category']>('all');
  const [targetQuery, setTargetQuery] = useState(
    'AI automatizace workflow zdarma + český Shorts dabing'
  );
  const [sourceUrl, setSourceUrl] = useState('');
  const [platform, setPlatform] = useState<'YouTube Shorts' | 'TikTok' | 'Instagram Reels' | 'YouTube 16:9'>(
    'YouTube Shorts'
  );
  const [durationSec, setDurationSec] = useState(15);
  const [isHarvesting, setIsHarvesting] = useState(false);
  const [harvestResult, setHarvestResult] = useState<OsintHarvestResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/v1/factory/osint-toolkit')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.tools && Array.isArray(data.tools)) {
          setTools(data.tools);
        }
      })
      .catch(() => {
        // Keep local constant fallback
      });
  }, []);

  const handleHarvest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetQuery.trim() || isHarvesting) return;
    setIsHarvesting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/v1/factory/osint-harvest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetQuery: targetQuery.trim(),
          sourceUrl: sourceUrl.trim() || undefined,
          platform,
          durationSec,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'OSINT extrakce selhala.');
        return;
      }
      setHarvestResult(data as OsintHarvestResult);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Chyba při komunikaci s OSINT enginem.');
    } finally {
      setIsHarvesting(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const filteredTools =
    catFilter === 'all' ? tools : tools.filter((t) => t.category === catFilter);

  return (
    <div
      className="space-y-5 font-mono text-xs"
      data-testid="osint-opengen-master-panel"
    >
      {/* Header Banner */}
      <div className="rounded-xl border border-emerald-500/35 bg-zinc-900/70 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPulseBadge status="free" label="100% ZDARMA · OPEN-SOURCE & OSINT STACK" />
            <a
              href="https://github.com/wedikcz/video"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-bold text-cyan-300 hover:bg-cyan-500/20 transition"
            >
              <Film className="h-3 w-3" />
              <span>github.com/wedikcz/video</span>
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
            <a
              href="https://github.com/wedikcz/Omniframe"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded border border-purple-500/40 bg-purple-500/10 px-2 py-0.5 text-[10px] font-bold text-purple-300 hover:bg-purple-500/20 transition"
            >
              <Layers className="h-3 w-3" />
              <span>github.com/wedikcz/Omniframe</span>
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
          <h2 className="text-base font-bold text-white">
            All-in-One Open Generative AI &amp; OSINT Video Arsenal (0 Kč bez API poplatků)
          </h2>
          <p className="text-[11px] text-zinc-400 max-w-3xl">
            Kompletní bezplatná sada OSINT nástrojů (yt-dlp, FFprobe, PySceneDetect, WhisperX) propojená s open-weights generátory (Wan 2.2, LTX-2.5, HunyuanVideo, CogVideoX-5B, Mochi-1, Open-Sora 2.0) a orchestrátory wedikcz/video &amp; wedikcz/Omniframe.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-bold text-emerald-400">
            {tools.length} Nástrojů · 0 Kreditů
          </span>
        </div>
      </div>

      {/* Modular Real-Time OSINT Trend Scrapers (4 Parallel Sources + SSE Live Stream + 0 Kč Render) */}
      <OsintLiveTrendsModule
        onApplyToOpenGen={onApplyToOpenGen}
        onApplyToTitanCore={onApplyToTitanCore}
        onGenerateFreeVideoNow={onGenerateFreeVideoNow}
      />

      {/* Live OSINT Video & Trend Brief Harvester */}
      <form
        onSubmit={handleHarvest}
        data-testid="osint-harvest-form"
        className="rounded-xl border border-cyan-500/30 bg-zinc-900/50 p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-2.5">
          <div className="flex items-center gap-2 text-cyan-300 font-bold uppercase text-[11px]">
            <Search className="h-4 w-4" />
            <span>OSINT Harvest Engine · Extrakce Hooků, Střihů &amp; Omniframe Promptu</span>
          </div>
          <span className="text-[10px] text-emerald-400 font-bold">yt-dlp + PySceneDetect + Omniframe</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <label className="block md:col-span-5">
            <span className="block text-[10px] text-zinc-400 mb-1">Cílové téma / klíčové slovo *</span>
            <input
              type="text"
              required
              data-testid="osint-query-input"
              value={targetQuery}
              onChange={(e) => setTargetQuery(e.target.value)}
              placeholder="např. lokální AI video pipeline bez kreditů"
              className="w-full rounded border border-zinc-800 bg-zinc-950 px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
            />
          </label>

          <label className="block md:col-span-4">
            <span className="block text-[10px] text-zinc-400 mb-1">Zdrojová URL (volitelné, YouTube / TikTok / GitHub)</span>
            <input
              type="text"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://github.com/wedikcz/Omniframe"
              className="w-full rounded border border-zinc-800 bg-zinc-950 px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
            />
          </label>

          <label className="block md:col-span-2">
            <span className="block text-[10px] text-zinc-400 mb-1">Platforma</span>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as any)}
              className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-zinc-200 focus:outline-none"
            >
              <option value="YouTube Shorts">YouTube Shorts</option>
              <option value="TikTok">TikTok</option>
              <option value="Instagram Reels">Instagram Reels</option>
              <option value="YouTube 16:9">YouTube 16:9</option>
            </select>
          </label>

          <label className="block md:col-span-1">
            <span className="block text-[10px] text-zinc-400 mb-1">Stopáž</span>
            <input
              type="number"
              min={10}
              max={25}
              value={durationSec}
              onChange={(e) => setDurationSec(Math.max(10, Math.min(25, Number(e.target.value) || 15)))}
              className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-white tabular-nums"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5 text-[10px] text-zinc-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>Automatický audit licencí &amp; příprava 4-fázové osy pro YPP ≥ 92</span>
          </div>
          <button
            type="submit"
            data-testid="osint-harvest-btn"
            disabled={isHarvesting || !targetQuery.trim()}
            className="flex items-center gap-1.5 rounded bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2 font-bold text-black hover:opacity-90 disabled:opacity-40 transition"
          >
            {isHarvesting ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>EXTRAHUJI OSINT BRIEF...</span>
              </>
            ) : (
              <>
                <Globe className="h-3.5 w-3.5" />
                <span>SPUSTIT OSINT EXTRAKCI (0 KČ)</span>
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <div className="rounded border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-rose-300">
            {errorMsg}
          </div>
        )}
      </form>

      {/* Harvested Result Card */}
      {harvestResult && (
        <div
          data-testid="osint-harvest-result"
          className="rounded-xl border border-emerald-500/40 bg-zinc-900/60 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
            <div className="flex items-center gap-2">
              <StatusPulseBadge status="ready" label="OSINT BRIEF READY" />
              <span className="font-bold text-white">{harvestResult.platform}</span>
              <span className="text-zinc-400">· {harvestResult.licenseSafety}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="osint-load-opengen-btn"
                onClick={() => onApplyToOpenGen(harvestResult.omniframePrompt)}
                className="flex items-center gap-1 rounded bg-cyan-500 px-3 py-1 font-bold text-black hover:bg-cyan-400 transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Načíst do OpenGen Studio</span>
              </button>
              <button
                type="button"
                data-testid="osint-load-titancore-btn"
                onClick={() =>
                  onApplyToTitanCore(
                    harvestResult.titanCoreSeed.seriesName,
                    harvestResult.titanCoreSeed.visualDescription,
                    harvestResult.titanCoreSeed.durationSec
                  )
                }
                className="flex items-center gap-1 rounded bg-amber-400 px-3 py-1 font-bold text-black hover:bg-amber-300 transition"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>Předat do TitanCore YPP</span>
              </button>
            </div>
          </div>

          <div className="text-[11px] text-cyan-300">
            Doporučená pipeline: <span className="text-zinc-200">{harvestResult.recommendedPipeline}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 space-y-1.5">
              <div className="text-[10px] font-bold uppercase text-emerald-400">Detekované Hooky &amp; Scény</div>
              {harvestResult.sceneCuts.map((cut, i) => (
                <div key={i} className="flex items-center justify-between gap-2 text-[11px] border-b border-zinc-800/60 last:border-none pb-1">
                  <span className="text-zinc-200">{cut.cue}</span>
                  <span className="text-amber-400 tabular-nums shrink-0">
                    {cut.startSec.toFixed(1)}–{cut.endSec.toFixed(1)}s
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-purple-300">Omniframe Multi-Frame Prompt</span>
                <button
                  type="button"
                  onClick={() => handleCopy('omniframe-prompt', harvestResult.omniframePrompt)}
                  className="flex items-center gap-1 text-[10px] text-cyan-300 hover:text-white"
                >
                  {copiedId === 'omniframe-prompt' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedId === 'omniframe-prompt' ? 'Zkopírováno' : 'Kopírovat'}</span>
                </button>
              </div>
              <p className="text-[11px] text-zinc-300 leading-relaxed">{harvestResult.omniframePrompt}</p>
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCatFilter(tab.id)}
            className={`rounded-lg px-3 py-1.5 font-bold transition ${
              catFilter === tab.id
                ? 'bg-emerald-500 text-black'
                : 'border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {filteredTools.map((tool) => (
          <article
            key={tool.id}
            data-testid={`osint-tool-${tool.id}`}
            className="group rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex flex-col justify-between gap-3 hover:border-emerald-500/40 hover:-translate-y-0.5 transition-all duration-200"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-sans text-sm font-bold text-white leading-snug">{tool.name}</h3>
                  <div className="text-[10px] text-cyan-400 mt-0.5">{tool.license}</div>
                </div>
                <StatusPulseBadge status="free" label="0 KČ" />
              </div>

              <p className="text-[11px] text-zinc-300 leading-relaxed">{tool.summary}</p>

              <div className="flex flex-wrap gap-1">
                {tool.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[10px] text-zinc-400"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-zinc-800/80">
              <div className="flex items-center justify-between gap-2 rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[10px]">
                <span className="flex items-center gap-1.5 text-emerald-400 truncate">
                  <Terminal className="h-3 w-3 shrink-0" />
                  <span className="truncate">{tool.cliCommand}</span>
                </span>
                <button
                  type="button"
                  aria-label={`Kopírovat CLI příkaz pro ${tool.name}`}
                  onClick={() => handleCopy(tool.id, tool.cliCommand)}
                  className="text-zinc-400 hover:text-white shrink-0"
                >
                  {copiedId === tool.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <a
                  href={tool.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-cyan-300 hover:underline"
                >
                  <span>Repozitář / Dokumentace</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() => onApplyToOpenGen(`Použij ${tool.name} (${tool.capabilities.join(', ')}) pro generování 9:16 videa: ${targetQuery}`)}
                  className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-300 hover:bg-emerald-500/25 transition"
                >
                  <Play className="h-3 w-3" />
                  <span>Použít</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
