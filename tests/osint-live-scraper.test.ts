/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

process.env.NEXUS_SKIP_LISTEN = '1';

import test from 'node:test';
import assert from 'node:assert/strict';
import { AddressInfo } from 'node:net';
import {
  decodeHtmlEntities,
  isSafePublicHttpUrl,
  OSINT_SCRAPER_MODULES,
  parseGoogleTrendsRss,
  parseHnAlgoliaJson,
  parseRedditListingJson,
  runLiveOsintTrendScrape,
} from '../src/engines/osint_live_scraper.ts';
import { app } from '../server.ts';

test('OSINT SSRF guard blocks loopback, metadata, private IPs, and non-HTTP protocols', () => {
  assert.equal(isSafePublicHttpUrl('https://github.com/wedikcz/Omniframe').safe, true);
  assert.equal(isSafePublicHttpUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ').safe, true);

  assert.equal(isSafePublicHttpUrl('http://127.0.0.1:3000/v1/factory').safe, false);
  assert.equal(isSafePublicHttpUrl('http://localhost:8080/').safe, false);
  assert.equal(isSafePublicHttpUrl('http://169.254.169.254/latest/meta-data/').safe, false);
  assert.equal(isSafePublicHttpUrl('http://10.0.0.5/internal').safe, false);
  assert.equal(isSafePublicHttpUrl('http://192.168.1.1/').safe, false);
  assert.equal(isSafePublicHttpUrl('file:///etc/passwd').safe, false);
  assert.equal(isSafePublicHttpUrl('not-a-valid-url').safe, false);
});

test('OSINT pure parsers extract Google Trends RSS, Reddit JSON, and HN Algolia signals cleanly', () => {
  const cleanText = decodeHtmlEntities('<![CDATA[Wan 2.2 &amp; Omniframe <script>alert(1)</script>]]>');
  assert.equal(cleanText.includes('<script>'), false);
  assert.ok(cleanText.includes('Wan 2.2 & Omniframe'));

  const sampleRss = `<?xml version="1.0" encoding="UTF-8" ?>
    <rss xmlns:ht="https://trends.google.com/trending/rss">
      <channel>
        <item>
          <title><![CDATA[AI video generator zdarma CZ]]></title>
          <link>https://trends.google.com/trending/rss?geo=CZ</link>
          <ht:approx_traffic>50K+</ht:approx_traffic>
          <pubDate>Wed, 09 Dec 2026 12:00:00 GMT</pubDate>
        </item>
      </channel>
    </rss>`;
  const rssSignals = parseGoogleTrendsRss(sampleRss, 'CZ', 'YouTube Shorts', 15, 'AI video');
  assert.equal(rssSignals.length, 1);
  assert.equal(rssSignals[0].sourceModule, 'google_trends_rss');
  assert.equal(rssSignals[0].isLiveData, true);
  assert.ok(rssSignals[0].velocityScore >= 75);
  assert.ok(rssSignals[0].suggestedHookCz.includes('AI video generator zdarma CZ'));

  const redditSignals = parseRedditListingJson(
    {
      data: {
        children: [
          { data: { stickied: true, id: 'pin', title: 'Pinned rules' } },
          {
            data: {
              stickied: false,
              id: 'abc123',
              title: 'LTX-2.5 local zero cost 9:16 shorts workflow',
              score: 640,
              num_comments: 72,
              permalink: '/r/aivideo/comments/abc123/ltx/',
              subreddit_name_prefixed: 'r/aivideo',
              created_utc: 1765200000,
            },
          },
        ],
      },
    },
    'YouTube Shorts',
    15
  );
  assert.equal(redditSignals.length, 1);
  assert.equal(redditSignals[0].sourceLabel, 'r/aivideo');
  assert.equal(redditSignals[0].recommendedFreeModelId, 'wedikcz-video-titancore');

  const hnSignals = parseHnAlgoliaJson(
    {
      hits: [
        {
          objectID: '42001',
          title: 'Show HN: CogVideoX-5B + ComfyUI Local Render',
          url: 'https://github.com/wedikcz/Omniframe',
          points: 310,
          num_comments: 45,
          created_at: '2026-12-09T10:00:00Z',
        },
      ],
    },
    'YouTube Shorts',
    15
  );
  assert.equal(hnSignals.length, 1);
  assert.equal(hnSignals[0].recommendedFreeModelId, 'cogvideox-5b-open');
});

test('runLiveOsintTrendScrape executes all 4 modules in parallel with mocked fetchImpl', async () => {
  const mockFetch = (async (input: string | URL) => {
    const url = String(input);
    if (url.includes('trends.google.com')) {
      return new Response(
        `<rss xmlns:ht="https://trends.google.com/trending/rss"><channel><item><title>Omniframe AI Video</title><ht:approx_traffic>100K+</ht:approx_traffic></item></channel></rss>`,
        { status: 200 }
      );
    }
    if (url.includes('reddit.com')) {
      return new Response(
        JSON.stringify({
          data: {
            children: [
              {
                data: {
                  id: 'r1',
                  title: 'Open-Sora 2.0 vs Wan 2.2 speed test',
                  score: 880,
                  num_comments: 95,
                  permalink: '/r/aivideo/comments/r1/',
                  subreddit_name_prefixed: 'r/aivideo',
                },
              },
            ],
          },
        }),
        { status: 200 }
      );
    }
    if (url.includes('hn.algolia.com')) {
      return new Response(
        JSON.stringify({
          hits: [
            {
              objectID: '991',
              title: 'wedikcz/video MIT Czech YPP Shorts Pipeline',
              url: 'https://github.com/wedikcz/video',
              points: 420,
              num_comments: 60,
            },
          ],
        }),
        { status: 200 }
      );
    }
    if (url.includes('youtube.com/oembed')) {
      return new Response(
        JSON.stringify({
          title: 'Jak generovat AI videa zdarma v 9:16 bez API',
          author_name: 'wedikcz',
        }),
        { status: 200 }
      );
    }
    return new Response('<html><title>Fallback</title></html>', { status: 200 });
  }) as typeof fetch;

  const result = await runLiveOsintTrendScrape({
    query: 'AI video zdarma',
    geo: 'CZ',
    customUrl: 'https://www.youtube.com/watch?v=test123',
    platform: 'YouTube Shorts',
    durationSec: 15,
    fetchImpl: mockFetch,
  });

  assert.equal(result.cost, 'ZDARMA (0 Kč)');
  assert.equal(result.liveSourceCount, 4);
  assert.equal(result.signals.length, 4);
  assert.ok(result.signals.every((s) => s.isLiveData === true));
  assert.ok(result.aggregatedKeywords.length > 0);
  assert.ok(result.bestOpportunity);
  for (let i = 1; i < result.signals.length; i++) {
    assert.ok(result.signals[i - 1].velocityScore >= result.signals[i].velocityScore);
  }
});

test('runLiveOsintTrendScrape degrades gracefully to fallback cache when network throws', async () => {
  const failingFetch = (async () => {
    throw new Error('ECONNREFUSED');
  }) as typeof fetch;

  const result = await runLiveOsintTrendScrape({
    query: 'Lokální video generátor',
    geo: 'US',
    modules: ['google_trends_rss', 'reddit_viral_radar'],
    fetchImpl: failingFetch,
  });

  assert.equal(result.liveSourceCount, 0);
  assert.equal(result.signals.length, 2);
  assert.ok(result.moduleStatuses.every((m) => m.status === 'fallback'));
});

test('Express HTTP API exposes OSINT scraper modules, live scrape endpoint, SSRF guard, and SSE stream', async () => {
  const server = app.listen(0);
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const modRes = await fetch(`${baseUrl}/v1/factory/osint-modules`);
    assert.equal(modRes.status, 200);
    const modJson = (await modRes.json()) as { modules: typeof OSINT_SCRAPER_MODULES };
    assert.equal(modJson.modules.length, 4);
    assert.ok(modJson.modules.every((m) => m.cost === 'ZDARMA (0 Kč)'));

    const scrapeRes = await fetch(`${baseUrl}/v1/factory/osint-scrape-live`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: 'Omniframe CZ',
        geo: 'CZ',
        customUrl: 'http://169.254.169.254/latest/meta-data/',
        offlineDemo: true,
      }),
    });
    assert.equal(scrapeRes.status, 200);
    const scrapeJson = (await scrapeRes.json()) as Awaited<ReturnType<typeof runLiveOsintTrendScrape>>;
    assert.equal(scrapeJson.cost, 'ZDARMA (0 Kč)');
    assert.ok(scrapeJson.signals.length >= 3);
    const inspectorStatus = scrapeJson.moduleStatuses.find((m) => m.moduleId === 'web_oembed_inspector');
    assert.equal(inspectorStatus?.status, 'skipped');

    const controller = new AbortController();
    const sseRes = await fetch(`${baseUrl}/v1/factory/osint-trends/stream?offlineDemo=1&geo=CZ`, {
      signal: controller.signal,
    });
    assert.equal(sseRes.status, 200);
    assert.ok((sseRes.headers.get('content-type') || '').includes('text/event-stream'));

    const reader = sseRes.body!.getReader();
    const decoder = new TextDecoder();
    let collected = '';
    while (!collected.includes('event: osint_batch') || !collected.includes('\n\n')) {
      const { value, done } = await reader.read();
      if (done) break;
      collected += decoder.decode(value, { stream: true });
    }
    controller.abort();
    assert.ok(collected.includes('event: osint_batch'));
    assert.ok(collected.includes('ZDARMA (0 Kč)'));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
