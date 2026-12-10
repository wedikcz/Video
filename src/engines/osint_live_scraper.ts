/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type OsintScraperModuleId =
  | 'google_trends_rss'
  | 'reddit_viral_radar'
  | 'hn_github_open_ai'
  | 'web_oembed_inspector';

export type OsintGeoRegion = 'CZ' | 'US' | 'GLOBAL';

export interface OsintScraperModuleSpec {
  id: OsintScraperModuleId;
  name: string;
  sourceLabel: string;
  cost: 'ZDARMA (0 Kč)';
  description: string;
  refreshCadence: string;
  defaultEnabled: boolean;
}

export interface OsintModuleExecutionStatus {
  moduleId: OsintScraperModuleId;
  moduleName: string;
  status: 'live' | 'fallback' | 'skipped';
  itemCount: number;
  latencyMs: number;
  sourceEndpoint: string;
  note?: string;
}

export interface OsintScrapedTrendSignal {
  id: string;
  sourceModule: OsintScraperModuleId;
  sourceLabel: string;
  title: string;
  url: string;
  publishedAt: string;
  isLiveData: boolean;
  engagementScore: number;
  velocityScore: number;
  velocityLabel: string;
  trafficOrMetrics: string;
  keywords: string[];
  suggestedHookCz: string;
  freeVideoPrompt: string;
  recommendedFreeModelId:
    | 'wedikcz-omniframe'
    | 'wedikcz-video-titancore'
    | 'cogvideox-5b-open'
    | 'opensora-2-free'
    | 'nexus-local-director';
  titanCoreSeed: {
    seriesName: string;
    visualDescription: string;
    durationSec: number;
    humorStyle: string;
  };
}

export interface OsintLiveScrapeRequest {
  query?: string;
  geo?: OsintGeoRegion;
  modules?: OsintScraperModuleId[];
  customUrl?: string;
  platform?: 'YouTube Shorts' | 'TikTok' | 'Instagram Reels' | 'YouTube 16:9';
  durationSec?: number;
  offlineDemo?: boolean;
  fetchImpl?: typeof fetch;
}

export interface OsintLiveScrapeResponse {
  scrapedAt: string;
  query: string;
  geo: OsintGeoRegion;
  platform: string;
  cost: 'ZDARMA (0 Kč)';
  liveSourceCount: number;
  totalSignals: number;
  moduleStatuses: OsintModuleExecutionStatus[];
  aggregatedKeywords: string[];
  bestOpportunity: OsintScrapedTrendSignal | null;
  signals: OsintScrapedTrendSignal[];
}

export const OSINT_SCRAPER_MODULES: OsintScraperModuleSpec[] = [
  {
    id: 'google_trends_rss',
    name: 'Google Trends & News RSS Radar',
    sourceLabel: 'Google Trends RSS',
    cost: 'ZDARMA (0 Kč)',
    description:
      'Real-time scraping aktuálních vyhledávacích špiček (CZ / US / Global) bez API klíče přímo z veřejného RSS feedu.',
    refreshCadence: 'Live každých 60s',
    defaultEnabled: true,
  },
  {
    id: 'reddit_viral_radar',
    name: 'Reddit Viral & AI Video Radar',
    sourceLabel: 'Reddit Public JSON',
    cost: 'ZDARMA (0 Kč)',
    description:
      'Sleduje horké diskuse a virální klipy v r/aivideo, r/StableDiffusion, r/LocalLLaMA a r/czech podle tempa upvotů.',
    refreshCadence: 'Real-time JSON',
    defaultEnabled: true,
  },
  {
    id: 'hn_github_open_ai',
    name: 'HN & GitHub Open-Weights Pulse',
    sourceLabel: 'HN Algolia + GitHub',
    cost: 'ZDARMA (0 Kč)',
    description:
      'Zachytává nově vydané open-source video modely (Wan 2.2, LTX-2.5, CogVideoX, ComfyUI, Omniframe) a AI trendy.',
    refreshCadence: 'Real-time API',
    defaultEnabled: true,
  },
  {
    id: 'web_oembed_inspector',
    name: 'URL / YouTube oEmbed OSINT Inspector',
    sourceLabel: 'oEmbed & OpenGraph',
    cost: 'ZDARMA (0 Kč)',
    description:
      'Bezpečný OSINT extractor titulků, OpenGraph metadat a YouTube oEmbed informací z libovolné veřejné URL adresy.',
    refreshCadence: 'Na vyžádání',
    defaultEnabled: true,
  },
];

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSafePublicHttpUrl(rawUrl: string): { safe: boolean; reason?: string; parsed?: URL } {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { safe: false, reason: 'Povoleny jsou pouze HTTP/HTTPS adresy.' };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return { safe: false, reason: 'Interní nebo privátní síťové adresy jsou z bezpečnostních důvodů blokovány.' };
    }
    return { safe: true, parsed };
  } catch {
    return { safe: false, reason: 'Neplatný formát URL adresy.' };
  }
}

export function extractKeywordsFromTitle(title: string): string[] {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'your', 'how', 'why',
    'pro', 'jak', 'jsem', 'jsou', 'nebo', 'jsme', 'ktere', 'které', 'ktery', 'video',
    'what', 'when', 'new', 'open', 'free', 'show', 'using', 'over', 'after',
  ]);
  const words = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  return Array.from(new Set(words)).slice(0, 5);
}

function chooseFreeModelForSignal(
  title: string,
  sourceModule: OsintScraperModuleId
): OsintScrapedTrendSignal['recommendedFreeModelId'] {
  const lower = title.toLowerCase();
  if (lower.includes('dabing') || lower.includes('shorts') || lower.includes('cz') || lower.includes('humor')) {
    return 'wedikcz-video-titancore';
  }
  if (lower.includes('cogvideo') || lower.includes('lora') || lower.includes('comfy')) {
    return 'cogvideox-5b-open';
  }
  if (lower.includes('sora') || lower.includes('long') || lower.includes('sequence')) {
    return 'opensora-2-free';
  }
  if (sourceModule === 'google_trends_rss') {
    return 'nexus-local-director';
  }
  return 'wedikcz-omniframe';
}

export function buildSignalFromRaw(params: {
  id: string;
  sourceModule: OsintScraperModuleId;
  sourceLabel: string;
  title: string;
  url: string;
  publishedAt?: string;
  isLiveData: boolean;
  engagementScore: number;
  trafficOrMetrics: string;
  platform: string;
  durationSec: number;
}): OsintScrapedTrendSignal {
  const cleanTitle = decodeHtmlEntities(params.title).slice(0, 140) || 'AI Video Trend';
  const keywords = extractKeywordsFromTitle(cleanTitle);
  const clampedScore = Math.max(45, Math.min(99, Math.round(params.engagementScore)));
  const velocityLabel =
    clampedScore >= 90 ? 'EXPLOSIVE' : clampedScore >= 78 ? 'RISING FAST' : 'STEADY';
  const recommendedFreeModelId = chooseFreeModelForSignal(cleanTitle, params.sourceModule);

  const shortTopic = cleanTitle.split(/[:|–—-]/)[0].trim().slice(0, 55);
  const seriesWords = shortTopic
    .split(/\s+/)
    .slice(0, 3)
    .join(' ')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim() || 'Trend Radar';

  return {
    id: params.id,
    sourceModule: params.sourceModule,
    sourceLabel: params.sourceLabel,
    title: cleanTitle,
    url: params.url,
    publishedAt: params.publishedAt || new Date().toISOString(),
    isLiveData: params.isLiveData,
    engagementScore: clampedScore,
    velocityScore: clampedScore,
    velocityLabel,
    trafficOrMetrics: params.trafficOrMetrics,
    keywords,
    suggestedHookCz: `Všichni teď řeší "${shortTopic}" — takhle to zdarma přetavíte ve virální ${params.platform} během minuty!`,
    freeVideoPrompt: `${params.platform === 'YouTube 16:9' ? '16:9 widescreen' : 'Vertical 9:16 1080x1920'} dynamic visual showcase inspired by trending topic "${cleanTitle}". Fast 2.0s opening hook cut, wedikcz/Omniframe multi-frame consistency, crisp foreground contrast for Czech kinetic captions, zero watermarks, 0 Kc open-weights workflow.`,
    recommendedFreeModelId,
    titanCoreSeed: {
      seriesName: `${seriesWords} CZ`,
      visualDescription: `${cleanTitle} (${params.sourceLabel} live OSINT trend převedený pro český Shorts dabing 9:16)`,
      durationSec: params.durationSec,
      humorStyle: 'ostrá satirická OSINT glosa k aktuálnímu trendu',
    },
  };
}

export function parseGoogleTrendsRss(
  xmlText: string,
  geo: OsintGeoRegion,
  platform: string,
  durationSec: number,
  queryFilter: string
): OsintScrapedTrendSignal[] {
  const items: OsintScrapedTrendSignal[] = [];
  const itemMatches = xmlText.match(/<item>[\s\S]*?<\/item>/gi) || [];
  const filterTokens = queryFilter
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  for (let i = 0; i < itemMatches.length && items.length < 6; i++) {
    const block = itemMatches[i];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const trafficMatch = block.match(/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/i);
    const pubDateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

    const rawTitle = decodeHtmlEntities(titleMatch?.[1] || '');
    if (!rawTitle) continue;

    const trafficStr = decodeHtmlEntities(trafficMatch?.[1] || '10K+');
    const numericTraffic = parseInt(trafficStr.replace(/[^\d]/g, ''), 10) || 10;
    const matchesQuery =
      filterTokens.length === 0 ||
      filterTokens.some((tok) => rawTitle.toLowerCase().includes(tok));

    const baseScore = Math.min(98, 72 + Math.round(Math.log10(Math.max(10, numericTraffic)) * 6) + (matchesQuery ? 8 : 0));

    items.push(
      buildSignalFromRaw({
        id: `gtrends-${geo.toLowerCase()}-${i + 1}`,
        sourceModule: 'google_trends_rss',
        sourceLabel: `Google Trends (${geo})`,
        title: rawTitle,
        url: decodeHtmlEntities(linkMatch?.[1] || `https://trends.google.com/trending?geo=${geo}`),
        publishedAt: pubDateMatch?.[1] ? new Date(pubDateMatch[1]).toISOString() : undefined,
        isLiveData: true,
        engagementScore: baseScore,
        trafficOrMetrics: `${trafficStr} hledání`,
        platform,
        durationSec,
      })
    );
  }
  return items;
}

export function parseRedditListingJson(
  payload: any,
  platform: string,
  durationSec: number
): OsintScrapedTrendSignal[] {
  const children = Array.isArray(payload?.data?.children) ? payload.data.children : [];
  const out: OsintScrapedTrendSignal[] = [];

  for (let i = 0; i < children.length && out.length < 6; i++) {
    const post = children[i]?.data;
    if (!post || !post.title || post.stickied) continue;
    const score = Number(post.score) || 0;
    const comments = Number(post.num_comments) || 0;
    const engagement = Math.min(98, 66 + Math.round(Math.log10(Math.max(10, score + comments * 2)) * 9));
    const permalink = typeof post.permalink === 'string'
      ? `https://www.reddit.com${post.permalink}`
      : 'https://www.reddit.com/r/aivideo/';

    out.push(
      buildSignalFromRaw({
        id: `reddit-${post.id || i}`,
        sourceModule: 'reddit_viral_radar',
        sourceLabel: post.subreddit_name_prefixed || 'r/aivideo',
        title: String(post.title),
        url: permalink,
        publishedAt: post.created_utc ? new Date(post.created_utc * 1000).toISOString() : undefined,
        isLiveData: true,
        engagementScore: engagement,
        trafficOrMetrics: `${score} upvotů · ${comments} kom.`,
        platform,
        durationSec,
      })
    );
  }
  return out;
}

export function parseHnAlgoliaJson(
  payload: any,
  platform: string,
  durationSec: number
): OsintScrapedTrendSignal[] {
  const hits = Array.isArray(payload?.hits) ? payload.hits : [];
  const out: OsintScrapedTrendSignal[] = [];

  for (let i = 0; i < hits.length && out.length < 5; i++) {
    const hit = hits[i];
    if (!hit?.title) continue;
    const points = Number(hit.points) || 5;
    const comments = Number(hit.num_comments) || 0;
    const score = Math.min(97, 65 + Math.round(Math.log10(Math.max(10, points + comments * 2)) * 10));
    const itemUrl = hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;

    out.push(
      buildSignalFromRaw({
        id: `hn-${hit.objectID || i}`,
        sourceModule: 'hn_github_open_ai',
        sourceLabel: 'Hacker News Live',
        title: String(hit.title),
        url: itemUrl,
        publishedAt: hit.created_at || undefined,
        isLiveData: true,
        engagementScore: score,
        trafficOrMetrics: `${points} bodů · ${comments} kom.`,
        platform,
        durationSec,
      })
    );
  }
  return out;
}

async function fetchWithTimeout(
  fetchFn: typeof fetch,
  url: string,
  timeoutMs = 4000,
  headers?: Record<string, string>
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'NEXUS-X-OS-OSINT-Radar/1.0 (open-source-research)',
        Accept: 'application/json, application/xml, text/xml, text/html',
        ...(headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function getFallbackSignalsForModule(
  moduleId: OsintScraperModuleId,
  query: string,
  geo: OsintGeoRegion,
  platform: string,
  durationSec: number
): OsintScrapedTrendSignal[] {
  const q = query.trim() || 'AI video zdarma';
  if (moduleId === 'google_trends_rss') {
    return [
      buildSignalFromRaw({
        id: `fallback-gt-${geo.toLowerCase()}-1`,
        sourceModule: 'google_trends_rss',
        sourceLabel: `Trends Fallback (${geo})`,
        title: `${q} — Open-Source AI Video Workflow 2026`,
        url: `https://trends.google.com/trending?geo=${geo}`,
        isLiveData: false,
        engagementScore: 86,
        trafficOrMetrics: '20K+ hledání (cache)',
        platform,
        durationSec,
      }),
    ];
  }
  if (moduleId === 'reddit_viral_radar') {
    return [
      buildSignalFromRaw({
        id: 'fallback-reddit-1',
        sourceModule: 'reddit_viral_radar',
        sourceLabel: 'r/aivideo (Fallback)',
        title: `Wan 2.2 + ComfyUI zero-cost 9:16 vertical pipeline for ${q}`,
        url: 'https://www.reddit.com/r/aivideo/',
        isLiveData: false,
        engagementScore: 88,
        trafficOrMetrics: '420 upvotů (cache)',
        platform,
        durationSec,
      }),
    ];
  }
  if (moduleId === 'hn_github_open_ai') {
    return [
      buildSignalFromRaw({
        id: 'fallback-hn-1',
        sourceModule: 'hn_github_open_ai',
        sourceLabel: 'GitHub Open-AI',
        title: 'wedikcz/Omniframe + LTX-2.5 real-time open video synthesis',
        url: 'https://github.com/wedikcz/Omniframe',
        isLiveData: false,
        engagementScore: 91,
        trafficOrMetrics: 'Open Weights 0 Kč',
        platform,
        durationSec,
      }),
    ];
  }
  return [
    buildSignalFromRaw({
      id: 'fallback-web-1',
      sourceModule: 'web_oembed_inspector',
      sourceLabel: 'wedikcz/video Repo',
      title: 'wedikcz/video: YPP-Safe MadLipz CZ MoviePy 2.x Factory',
      url: 'https://github.com/wedikcz/video',
      isLiveData: false,
      engagementScore: 89,
      trafficOrMetrics: 'Apache-2.0 · 0 Kč',
      platform,
      durationSec,
    }),
  ];
}

export async function runLiveOsintTrendScrape(
  req: OsintLiveScrapeRequest
): Promise<OsintLiveScrapeResponse> {
  const query = (req.query || '').trim() || 'AI video open source';
  const geo: OsintGeoRegion = req.geo === 'US' || req.geo === 'GLOBAL' ? req.geo : 'CZ';
  const platform = req.platform || 'YouTube Shorts';
  const durationSec = Math.max(10, Math.min(25, Math.round(req.durationSec || 15)));
  const selectedModules: OsintScraperModuleId[] =
    req.modules && req.modules.length > 0
      ? req.modules
      : ['google_trends_rss', 'reddit_viral_radar', 'hn_github_open_ai', 'web_oembed_inspector'];

  const fetchFn = req.fetchImpl || fetch;
  const skipLiveNetwork = Boolean(req.offlineDemo) || (Boolean(process.env.NODE_TEST_CONTEXT) && !req.fetchImpl);

  const moduleStatuses: OsintModuleExecutionStatus[] = [];
  const allSignals: OsintScrapedTrendSignal[] = [];

  const tasks = selectedModules.map(async (moduleId) => {
    const started = Date.now();

    if (moduleId === 'google_trends_rss') {
      const geoParam = geo === 'GLOBAL' ? 'US' : geo;
      const endpoint = `https://trends.google.com/trending/rss?geo=${geoParam}`;
      if (!skipLiveNetwork) {
        try {
          const res = await fetchWithTimeout(fetchFn, endpoint, 3800);
          if (res.ok) {
            const xml = await res.text();
            const parsed = parseGoogleTrendsRss(xml, geo, platform, durationSec, query);
            if (parsed.length > 0) {
              moduleStatuses.push({
                moduleId,
                moduleName: 'Google Trends RSS',
                status: 'live',
                itemCount: parsed.length,
                latencyMs: Date.now() - started,
                sourceEndpoint: endpoint,
              });
              allSignals.push(...parsed);
              return;
            }
          }
        } catch (err: any) {
          moduleStatuses.push({
            moduleId,
            moduleName: 'Google Trends RSS',
            status: 'fallback',
            itemCount: 1,
            latencyMs: Date.now() - started,
            sourceEndpoint: endpoint,
            note: err?.name === 'AbortError' ? 'Timeout RSS feedu — použit fallback' : 'Fallback cache',
          });
          allSignals.push(...getFallbackSignalsForModule(moduleId, query, geo, platform, durationSec));
          return;
        }
      }
      const fb = getFallbackSignalsForModule(moduleId, query, geo, platform, durationSec);
      moduleStatuses.push({
        moduleId,
        moduleName: 'Google Trends RSS',
        status: 'fallback',
        itemCount: fb.length,
        latencyMs: Date.now() - started,
        sourceEndpoint: endpoint,
        note: skipLiveNetwork ? 'Offline demo režim' : 'Prázdný RSS feed — použit fallback',
      });
      allSignals.push(...fb);
      return;
    }

    if (moduleId === 'reddit_viral_radar') {
      const encodedQ = encodeURIComponent(`${query} OR aivideo`);
      const endpoint =
        query && query.toLowerCase() !== 'ai video open source'
          ? `https://www.reddit.com/search.json?q=${encodedQ}&sort=hot&t=week&limit=6`
          : 'https://www.reddit.com/r/aivideo/hot.json?limit=6';
      if (!skipLiveNetwork) {
        try {
          const res = await fetchWithTimeout(fetchFn, endpoint, 3800);
          if (res.ok) {
            const json = await res.json();
            const parsed = parseRedditListingJson(json, platform, durationSec);
            if (parsed.length > 0) {
              moduleStatuses.push({
                moduleId,
                moduleName: 'Reddit Viral Radar',
                status: 'live',
                itemCount: parsed.length,
                latencyMs: Date.now() - started,
                sourceEndpoint: endpoint,
              });
              allSignals.push(...parsed);
              return;
            }
          }
        } catch {
          // fall through to fallback
        }
      }
      const fb = getFallbackSignalsForModule(moduleId, query, geo, platform, durationSec);
      moduleStatuses.push({
        moduleId,
        moduleName: 'Reddit Viral Radar',
        status: 'fallback',
        itemCount: fb.length,
        latencyMs: Date.now() - started,
        sourceEndpoint: endpoint,
        note: skipLiveNetwork ? 'Offline demo režim' : 'Rate-limit / síťový fallback',
      });
      allSignals.push(...fb);
      return;
    }

    if (moduleId === 'hn_github_open_ai') {
      const encodedQ = encodeURIComponent(query.split(/\s+/).slice(0, 3).join(' ') || 'ai video');
      const endpoint = `https://hn.algolia.com/api/v1/search?query=${encodedQ}&tags=story&hitsPerPage=5`;
      if (!skipLiveNetwork) {
        try {
          const res = await fetchWithTimeout(fetchFn, endpoint, 3800);
          if (res.ok) {
            const json = await res.json();
            const parsed = parseHnAlgoliaJson(json, platform, durationSec);
            if (parsed.length > 0) {
              moduleStatuses.push({
                moduleId,
                moduleName: 'HN & Open-AI Pulse',
                status: 'live',
                itemCount: parsed.length,
                latencyMs: Date.now() - started,
                sourceEndpoint: endpoint,
              });
              allSignals.push(...parsed);
              return;
            }
          }
        } catch {
          // fall through
        }
      }
      const fb = getFallbackSignalsForModule(moduleId, query, geo, platform, durationSec);
      moduleStatuses.push({
        moduleId,
        moduleName: 'HN & Open-AI Pulse',
        status: 'fallback',
        itemCount: fb.length,
        latencyMs: Date.now() - started,
        sourceEndpoint: endpoint,
        note: skipLiveNetwork ? 'Offline demo režim' : 'Síťový fallback',
      });
      allSignals.push(...fb);
      return;
    }

    if (moduleId === 'web_oembed_inspector') {
      const targetUrl = req.customUrl?.trim() || 'https://github.com/wedikcz/Omniframe';
      const safety = isSafePublicHttpUrl(targetUrl);
      if (!safety.safe) {
        moduleStatuses.push({
          moduleId,
          moduleName: 'URL OSINT Inspector',
          status: 'skipped',
          itemCount: 0,
          latencyMs: Date.now() - started,
          sourceEndpoint: targetUrl,
          note: safety.reason || 'Blokovaná URL adresa.',
        });
        return;
      }

      const isYouTube =
        safety.parsed!.hostname.includes('youtube.com') || safety.parsed!.hostname.includes('youtu.be');
      const fetchTarget = isYouTube
        ? `https://www.youtube.com/oembed?url=${encodeURIComponent(targetUrl)}&format=json`
        : targetUrl;

      if (!skipLiveNetwork) {
        try {
          const res = await fetchWithTimeout(fetchFn, fetchTarget, 3800);
          if (res.ok) {
            if (isYouTube) {
              const oembed = (await res.json()) as { title?: string; author_name?: string };
              if (oembed?.title) {
                const sig = buildSignalFromRaw({
                  id: `oembed-${Date.now().toString(36)}`,
                  sourceModule: 'web_oembed_inspector',
                  sourceLabel: `YouTube oEmbed (${oembed.author_name || 'Creator'})`,
                  title: oembed.title,
                  url: targetUrl,
                  isLiveData: true,
                  engagementScore: 93,
                  trafficOrMetrics: 'Live YouTube oEmbed',
                  platform,
                  durationSec,
                });
                moduleStatuses.push({
                  moduleId,
                  moduleName: 'URL OSINT Inspector',
                  status: 'live',
                  itemCount: 1,
                  latencyMs: Date.now() - started,
                  sourceEndpoint: fetchTarget,
                });
                allSignals.push(sig);
                return;
              }
            } else {
              const html = (await res.text()).slice(0, 60000);
              const ogTitle =
                html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
                html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ||
                '';
              if (ogTitle.trim()) {
                const sig = buildSignalFromRaw({
                  id: `web-${Date.now().toString(36)}`,
                  sourceModule: 'web_oembed_inspector',
                  sourceLabel: `URL OSINT (${safety.parsed!.hostname})`,
                  title: ogTitle,
                  url: targetUrl,
                  isLiveData: true,
                  engagementScore: 90,
                  trafficOrMetrics: `Live HTTP ${res.status}`,
                  platform,
                  durationSec,
                });
                moduleStatuses.push({
                  moduleId,
                  moduleName: 'URL OSINT Inspector',
                  status: 'live',
                  itemCount: 1,
                  latencyMs: Date.now() - started,
                  sourceEndpoint: fetchTarget,
                });
                allSignals.push(sig);
                return;
              }
            }
          }
        } catch {
          // fall through
        }
      }

      const fb = getFallbackSignalsForModule(moduleId, query, geo, platform, durationSec);
      moduleStatuses.push({
        moduleId,
        moduleName: 'URL OSINT Inspector',
        status: 'fallback',
        itemCount: fb.length,
        latencyMs: Date.now() - started,
        sourceEndpoint: fetchTarget,
        note: skipLiveNetwork ? 'Offline demo režim' : 'Fallback OSINT metadata',
      });
      allSignals.push(...fb);
    }
  });

  await Promise.all(tasks);

  allSignals.sort((a, b) => b.velocityScore - a.velocityScore);

  const keywordCounts = new Map<string, number>();
  for (const sig of allSignals) {
    for (const kw of sig.keywords) {
      keywordCounts.set(kw, (keywordCounts.get(kw) || 0) + 1);
    }
  }
  const aggregatedKeywords = Array.from(keywordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([k]) => `#${k}`);

  const liveSourceCount = moduleStatuses.filter((m) => m.status === 'live').length;

  return {
    scrapedAt: new Date().toISOString(),
    query,
    geo,
    platform,
    cost: 'ZDARMA (0 Kč)',
    liveSourceCount,
    totalSignals: allSignals.length,
    moduleStatuses,
    aggregatedKeywords,
    bestOpportunity: allSignals[0] || null,
    signals: allSignals,
  };
}
