/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ExternalLink,
  Flame,
  Globe,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  Video,
  Wand2,
} from 'lucide-react';
import {
  OSINT_SCRAPER_MODULES,
  OsintGeoRegion,
  OsintLiveScrapeResponse,
  OsintScrapedTrendSignal,
  OsintScraperModuleId,
  OsintScraperModuleSpec,
} from '../engines/osint_live_scraper.ts';
import { StatusPulseBadge } from './StatusPulseBadge.tsx';

interface OsintLiveTrendsModuleProps {
  onApplyToOpenGen: (prompt: string, modelId?: string) => void;
  onApplyToTitanCore: (
    seriesName: string,
    visualDescription: string,
    durationSec: number,
    humorStyle?: string
  ) => void;
  onGenerateFreeVideoNow?: (prompt: string, modelId: string) => void;
}

export const OsintLiveTrendsModule: React.FC<OsintLiveTrendsModuleProps> = ({
  onApplyToOpenGen,
  onApplyToTitanCore,
  onGenerateFreeVideoNow,
}) => {
  const [modules, setModules] = useState<OsintScraperModuleSpec[]>(OSINT_SCRAPER_MODULES);
  const [enabledModules, setEnabledModules] = useState<OsintScraperModuleId[]>(
    OSINT_SCRAPER_MODULES.filter((m) => m.defaultEnabled).map((m) => m.id)
  );
  const [query, setQuery] = useState('AI video open source');
  const [geo, setGeo] = useState<OsintGeoRegion>('CZ');
  const [customUrl, setCustomUrl] = useState('');
  const [platform, setPlatform] = useState<
    'YouTube Shorts' | 'TikTok' | 'Instagram Reels' | 'YouTube 16:9'
  >('YouTube Shorts');
  const [durationSec, setDurationSec] = useState(15);

  const [isScraping, setIsScraping] = useState(false);
  const [liveReport, setLiveReport] = useState<OsintLiveScrapeResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isAutoStream, setIsAutoStream] = useState(false);
  const [openSignalMenuId, setOpenSignalMenuId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/v1/factory/osint-modules')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.modules)) {
          setModules(data.modules);
        }
      })
      .catch(() => {
        // Keep local constant fallback
      });
  }, []);

  const executeScrape = async (overrideQuery?: string) => {
    const activeQuery = (overrideQuery !== undefined ? overrideQuery : query).trim() || 'AI video open source';
    if (overrideQuery !== undefined) {
      setQuery(activeQuery);
    }
    if (enabledModules.length === 0) {
      setErrorMsg('Vyberte alespoň jeden OSINT scraper modul.');
      return;
    }

    setIsScraping(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/v1/factory/osint-scrape-live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: activeQuery,
          geo,
          modules: enabledModules,
          customUrl: customUrl.trim() || undefined,
          platform,
          durationSec,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'Real-time OSINT scraping selhal.');
        return;
      }
      setLiveReport(data as OsintLiveScrapeResponse);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Chyba spojení s OSINT live scraperem.');
    } finally {
      setIsScraping(false);
    }
  };

  useEffect(() => {
    if (!isAutoStream || typeof EventSource === 'undefined') return;
    const params = new URLSearchParams({
      query: query.trim() || 'AI video open source',
      geo,
    });
    const es = new EventSource(`/v1/factory/osint-trends/stream?${params.toString()}`);
    es.addEventListener('osint_batch', (ev) => {
      try {
        const parsed = JSON.parse((ev as MessageEvent).data) as OsintLiveScrapeResponse;
        setLiveReport(parsed);
      } catch {
        // Ignore malformed SSE tick
      }
    });
    es.onerror = () => {
      // Keep quiet on transient disconnect; EventSource retries automatically
    };
    return () => {
      es.close();
    };
  }, [isAutoStream, geo]);

  const toggleModule = (id: OsintScraperModuleId) => {
    setEnabledModules((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const handleTriggerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeScrape();
  };

  const renderSignalCard = (sig: OsintScrapedTrendSignal) => {
    const isMenuOpen = openSignalMenuId === sig.id;
    return (
      <article
        key={sig.id}
        data-testid={`osint-signal-card-${sig.id}`}
        className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-3.5 flex flex-col justify-between gap-2.5 hover:border-cyan-500/45 transition-all duration-200"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <StatusPulseBadge
                status={sig.isLiveData ? 'ready' : 'queued'}
                label={sig.isLiveData ? 'LIVE SCRAPE' : 'FALLBACK'}
              />
              <span className="text-[10px] font-bold text-cyan-300 truncate">{sig.sourceLabel}</span>
            </div>
            <span
              className={`rounded border px-1.5 py-0.5 text-[10px] font-bold tabular-nums shrink-0 ${
                sig.velocityScore >= 90
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {sig.velocityScore}/100 · {sig.velocityLabel}
            </span>
          </div>

          <h4 className="font-sans text-sm font-bold text-white leading-snug line-clamp-2">
            {sig.title}
          </h4>

          <p className="text-[11px] text-amber-300/95 leading-relaxed">
            CZ Hook: &quot;{sig.suggestedHookCz}&quot;
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-zinc-400">
            <span>{sig.trafficOrMetrics}</span>
            <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-emerald-300 font-bold">
              0 Kč Model: {sig.recommendedFreeModelId}
            </span>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-zinc-800/80">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {onGenerateFreeVideoNow && (
                <button
                  type="button"
                  data-testid={`osint-render-free-${sig.id}`}
                  onClick={() => onGenerateFreeVideoNow(sig.freeVideoPrompt, sig.recommendedFreeModelId)}
                  className="inline-flex items-center gap-1 rounded bg-gradient-to-r from-emerald-400 to-cyan-400 px-2.5 py-1 text-[10px] font-bold text-black hover:opacity-90 transition"
                >
                  <Video className="h-3 w-3" />
                  <span>Vygenerovat 0 Kč video</span>
                </button>
              )}
              <button
                type="button"
                data-testid={`osint-signal-opengen-${sig.id}`}
                onClick={() => onApplyToOpenGen(sig.freeVideoPrompt, sig.recommendedFreeModelId)}
                className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-1 text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/25 transition"
              >
                <Sparkles className="h-3 w-3" />
                <span>Do OpenGen</span>
              </button>
            </div>

            <button
              type="button"
              data-testid={`osint-signal-menu-toggle-${sig.id}`}
              aria-expanded={isMenuOpen}
              onClick={() => setOpenSignalMenuId(isMenuOpen ? null : sig.id)}
              className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-300 hover:border-emerald-400 transition"
            >
              <span>Více</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform duration-200 ${isMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          <div className="nexus-card-menu" data-open={isMenuOpen ? 'true' : 'false'}>
            <div>
              <div className="pt-2 border-t border-zinc-800/80 space-y-2 text-[10px]">
                <p className="text-zinc-400 leading-relaxed">{sig.freeVideoPrompt}</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onApplyToTitanCore(
                        sig.titanCoreSeed.seriesName,
                        sig.titanCoreSeed.visualDescription,
                        sig.titanCoreSeed.durationSec,
                        sig.titanCoreSeed.humorStyle
                      )
                    }
                    className="inline-flex items-center gap-1 rounded bg-amber-400 px-2.5 py-1 font-bold text-black hover:bg-amber-300 transition"
                  >
                    <Wand2 className="h-3 w-3" />
                    <span>Předat do TitanCore YPP</span>
                  </button>
                  <a
                    href={sig.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-300 hover:underline"
                  >
                    <span>Otevřít zdroj</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section
      data-testid="osint-live-trends-module"
      className="rounded-xl border border-cyan-500/40 bg-zinc-900/65 p-4 sm:p-5 space-y-4 font-mono text-xs"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPulseBadge
              status={isAutoStream ? 'ready' : 'free'}
              label={isAutoStream ? 'AUTO-SSE RADAR AKTIVNÍ' : 'REAL-TIME OSINT SCRAPER · 0 KČ'}
            />
            <span className="rounded border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
              4 Živé zdroje · Bez API poplatků
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Pokročilé OSINT moduly pro real-time scraping trendů &amp; 0 Kč AI video</span>
          </h3>
          <p className="text-[11px] text-zinc-400">
            Paralelně sbírá aktuální špičky z Google Trends RSS, Reddit r/aivideo, Hacker News a libovolné veřejné URL/YouTube stránky a rovnou staví zadání pro bezplatné modely.
          </p>
        </div>

        <button
          type="button"
          data-testid="osint-sse-toggle-btn"
          aria-pressed={isAutoStream}
          onClick={() => setIsAutoStream((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-bold shrink-0 transition ${
            isAutoStream
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
              : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-cyan-400'
          }`}
        >
          <Radio className={`h-3.5 w-3.5 ${isAutoStream ? 'animate-pulse text-emerald-400' : 'text-zinc-400'}`} />
          <span>{isAutoStream ? 'Zastavit Auto-SSE Stream' : 'Zapnout Auto-SSE Radar'}</span>
        </button>
      </div>

      {/* Modular Scraper Toggle Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {modules.map((mod) => {
          const active = enabledModules.includes(mod.id);
          return (
            <button
              key={mod.id}
              type="button"
              data-testid={`osint-module-toggle-${mod.id}`}
              aria-pressed={active}
              onClick={() => toggleModule(mod.id)}
              className={`text-left rounded-lg border p-3 transition-all duration-150 space-y-1.5 ${
                active
                  ? 'border-emerald-500/60 bg-emerald-950/20'
                  : 'border-zinc-800 bg-zinc-950/70 opacity-70 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white text-[11px] truncate">{mod.name}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-bold shrink-0 ${
                    active
                      ? 'bg-emerald-500 text-black'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {active ? 'ZAP' : 'VYP'}
                </span>
              </div>
              <p className="text-[10px] text-zinc-400 line-clamp-2 leading-relaxed">
                {mod.description}
              </p>
              <div className="flex items-center justify-between text-[9px] text-cyan-300 pt-1">
                <span>{mod.refreshCadence}</span>
                <span className="text-emerald-400 font-bold">{mod.cost}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Scrape Form */}
      <form
        onSubmit={handleTriggerSubmit}
        data-testid="osint-live-scrape-form"
        className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-3.5 space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <label className="block md:col-span-4">
            <span className="block text-[10px] text-zinc-400 mb-1">Téma / Klíčové slovo pro radar</span>
            <input
              type="text"
              data-testid="osint-live-query-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="např. AI video open source, ComfyUI, Shorts..."
              className="w-full rounded border border-zinc-800 bg-zinc-900 px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
            />
          </label>

          <label className="block md:col-span-4">
            <span className="block text-[10px] text-zinc-400 mb-1">
              Veřejná URL / YouTube odkaz k inspekci (volitelné)
            </span>
            <input
              type="text"
              data-testid="osint-live-url-input"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://github.com/wedikcz/Omniframe"
              className="w-full rounded border border-zinc-800 bg-zinc-900 px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
            />
          </label>

          <label className="block md:col-span-2">
            <span className="block text-[10px] text-zinc-400 mb-1">Region (Trends)</span>
            <select
              data-testid="osint-live-geo-select"
              value={geo}
              onChange={(e) => setGeo(e.target.value as OsintGeoRegion)}
              className="w-full rounded border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-zinc-200 focus:outline-none"
            >
              <option value="CZ">CZ (Česko)</option>
              <option value="US">US (USA)</option>
              <option value="GLOBAL">GLOBAL</option>
            </select>
          </label>

          <label className="block md:col-span-2">
            <span className="block text-[10px] text-zinc-400 mb-1">Cílový formát</span>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as any)}
              className="w-full rounded border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-zinc-200 focus:outline-none"
            >
              <option value="YouTube Shorts">YouTube Shorts</option>
              <option value="TikTok">TikTok</option>
              <option value="Instagram Reels">Instagram Reels</option>
              <option value="YouTube 16:9">YouTube 16:9</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[10px] text-zinc-400">
            <span>Stopáž seedů:</span>
            {[12, 15, 20].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setDurationSec(sec)}
                className={`rounded border px-2 py-0.5 font-bold tabular-nums transition ${
                  durationSec === sec
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>

          <button
            type="submit"
            data-testid="osint-live-scrape-btn"
            disabled={isScraping || enabledModules.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-2 font-bold text-black hover:opacity-90 disabled:opacity-40 transition shadow-md"
          >
            {isScraping ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>SCRAPUJI ŽIVÉ TRENDY...</span>
              </>
            ) : (
              <>
                <Search className="h-3.5 w-3.5" />
                <span>SPUSTIT LIVE OSINT SCRAPING (0 KČ)</span>
              </>
            )}
          </button>
        </div>
      </form>

      {errorMsg && (
        <div className="rounded border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Live Scrape Report */}
      {liveReport && (
        <div className="space-y-3" data-testid="osint-live-results">
          {/* Telemetry & Keywords Bar */}
          <div className="rounded-lg border border-emerald-500/35 bg-zinc-950/90 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-400" />
                <span className="font-bold text-white">
                  Nalezeno {liveReport.totalSignals} signálů ({liveReport.liveSourceCount} živých HTTP zdrojů)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {liveReport.moduleStatuses.map((ms) => (
                  <span
                    key={ms.moduleId}
                    title={ms.note || ms.sourceEndpoint}
                    className={`rounded border px-2 py-0.5 text-[10px] tabular-nums ${
                      ms.status === 'live'
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : ms.status === 'skipped'
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                        : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {ms.moduleName}: {ms.status.toUpperCase()} ({ms.latencyMs}ms)
                  </span>
                ))}
              </div>
            </div>

            {liveReport.aggregatedKeywords.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-zinc-800/80">
                <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                  <Flame className="h-3 w-3 text-amber-400" />
                  <span>Hashtagy &amp; klíčová slova:</span>
                </span>
                {liveReport.aggregatedKeywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => executeScrape(kw.replace(/^#/, ''))}
                    className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] text-cyan-300 hover:border-cyan-400 transition"
                  >
                    {kw}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Scraped Trend Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {liveReport.signals.map(renderSignalCard)}
          </div>
        </div>
      )}
    </section>
  );
};
