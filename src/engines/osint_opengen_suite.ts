/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface OsintVideoToolSpec {
  id: string;
  name: string;
  category: 'repo_core' | 'osint_harvest' | 'open_weights_video' | 'audio_tts_asr' | 'compositor';
  license: string;
  cost: 'ZDARMA (0 Kč)';
  repoUrl: string;
  summary: string;
  cliCommand: string;
  capabilities: string[];
}

export interface OsintHarvestInput {
  targetQuery: string;
  sourceUrl?: string;
  platform?: 'YouTube Shorts' | 'TikTok' | 'Instagram Reels' | 'YouTube 16:9';
  durationSec?: number;
}

export interface OsintHarvestResult {
  harvestedAt: string;
  query: string;
  sourceUrl?: string;
  platform: string;
  licenseSafety: string;
  recommendedPipeline: string;
  detectedHooks: string[];
  sceneCuts: Array<{ startSec: number; endSec: number; cue: string }>;
  omniframePrompt: string;
  titanCoreSeed: {
    seriesName: string;
    visualDescription: string;
    durationSec: number;
    humorStyle: string;
  };
  cliPipelineCommands: string[];
}

export const FREE_OSINT_OPENGEN_TOOLKIT: OsintVideoToolSpec[] = [
  {
    id: 'wedikcz-video',
    name: 'wedikcz/video · TitanCore YPP Factory',
    category: 'repo_core',
    license: 'Apache-2.0',
    cost: 'ZDARMA (0 Kč)',
    repoUrl: 'https://github.com/wedikcz/video',
    summary:
      'Kompletní produkční video továrna s MoviePy 2.x, FFmpeg +faststart, YPP compliance (≥ 92/100), CZ dabingem ≤ 3.5 slova/s a Safe Zone y=1320.',
    cliCommand: 'python3 scripts/render_ypp_safe.py --manifest ./tmp/manifest.json --output ./storage/ypp_out.mp4 --mock',
    capabilities: ['MoviePy 2.x 9:16', 'Original Audio Strip', 'YPP Score ≥ 92', 'FFmpeg +faststart'],
  },
  {
    id: 'wedikcz-omniframe',
    name: 'wedikcz/Omniframe · Multi-Frame Video Hub',
    category: 'repo_core',
    license: 'Open Source MIT',
    cost: 'ZDARMA (0 Kč)',
    repoUrl: 'https://github.com/wedikcz/Omniframe',
    summary:
      'Jednotný open-source orchestrátor pro multi-frame kompozici, start/end keyframe přechody a propojení bezplatných lokálních video difuzních modelů.',
    cliCommand: 'git clone https://github.com/wedikcz/Omniframe && npx tsx omniframe/cli.ts --compose 9:16',
    capabilities: ['Multi-Frame Locking', 'OpenGen Bridge', 'Keyframe Interpolation', 'Zero-API Graph'],
  },
  {
    id: 'osint-ytdlp',
    name: 'yt-dlp · OSINT Video & Trend Extractor',
    category: 'osint_harvest',
    license: 'Unlicense (Public Domain)',
    cost: 'ZDARMA (0 Kč)',
    repoUrl: 'https://github.com/yt-dlp/yt-dlp',
    summary:
      'OSINT extrakce metadat, kapitol, trendových statistik, Creative Commons klipů a automatických titulků napříč YouTube, TikTok a 1 000+ portály.',
    cliCommand: 'yt-dlp --dump-json --write-auto-subs --sub-langs cs,en --skip-download "<URL_NEBO_YTSEARCH>"',
    capabilities: ['Metadata OSINT', 'CC License Filter', 'Subtitle Mining', 'Multi-Platform'],
  },
  {
    id: 'osint-ffprobe-mediainfo',
    name: 'FFprobe & MediaInfo · Forenzní Atom Inspec',
    category: 'osint_harvest',
    license: 'LGPL / BSD-2-Clause',
    cost: 'ZDARMA (0 Kč)',
    repoUrl: 'https://ffmpeg.org/ffprobe.html',
    summary:
      'Forenzní OSINT analýza kodeků, moov/mdat atomů, FPS, barevného prostoru, bitrate a loudness (-14 LUFS) bez nutnosti cokoliv nahrávat do cloudu.',
    cliCommand: 'ffprobe -v quiet -print_format json -show_format -show_streams input.mp4',
    capabilities: ['Atom Audit', 'Loudness EBU R128', 'Integrity Check', 'Zero Telemetry'],
  },
  {
    id: 'osint-pyscenedetect',
    name: 'PySceneDetect · Detekce střihů & Hooků',
    category: 'osint_harvest',
    license: 'BSD-3-Clause',
    cost: 'ZDARMA (0 Kč)',
    repoUrl: 'https://github.com/Breakthrough/PySceneDetect',
    summary:
      'Automaticky najde přesné časy střihů (timecodes), tempo scén a první 2.2s hook interval v analyzovaném videu pro přesné načasování.',
    cliCommand: 'scenedetect -i source.mp4 detect-content list-scenes split-video',
    capabilities: ['Cut Detection', 'Pacing Analysis', 'Auto Scene Split', 'CSV Export'],
  },
  {
    id: 'open-wan-22',
    name: 'Wan 2.2 + Wan 2.1 MoE (Open-Weights)',
    category: 'open_weights_video',
    license: 'Apache-2.0',
    cost: 'ZDARMA (0 Kč)',
    repoUrl: 'https://github.com/Wan-Video/Wan2.2',
    summary:
      'Špičkový bezplatný open-weights model pro Text-to-Video & Image-to-Video (T2V/I2V) s plynulou fyzikou a lokálním spuštěním v ComfyUI.',
    cliCommand: 'python3 generate.py --task t2v-A14B --size 720*1280 --prompt "Czech satire office cat"',
    capabilities: ['Open Weights', 'T2V & I2V', 'ComfyUI Ready', 'No Watermarks'],
  },
  {
    id: 'open-ltx-video',
    name: 'LTX-Video 2.5 (Lightricks Open)',
    category: 'open_weights_video',
    license: 'Apache-2.0 / LTX Open',
    cost: 'ZDARMA (0 Kč)',
    repoUrl: 'https://github.com/Lightricks/LTX-Video',
    summary:
      'Bleskový open-source DiT generátor videa schopný reálného času i na jedné GPU, ideální pro rychlé Shorts prototypy a klíčové snímky.',
    cliCommand: 'python3 inference.py --pipeline ltx-video-2.5 --height 1280 --width 720 --num_frames 121',
    capabilities: ['Realtime DiT', 'Low VRAM', 'Camera Keyframes', 'Apache-2.0'],
  },
  {
    id: 'open-hunyuan-cogvideo',
    name: 'HunyuanVideo & CogVideoX-5B & Mochi-1',
    category: 'open_weights_video',
    license: 'Open Source',
    cost: 'ZDARMA (0 Kč)',
    repoUrl: 'https://github.com/Tencent/HunyuanVideo',
    summary:
      'Trojice bezplatných kinematografických open-weights video modelů (Tencent HunyuanVideo, Zhipu CogVideoX-5B, Genmo Mochi-1) pro offline GPU render.',
    cliCommand: 'python3 sample_video.py --video-size 720 1280 --video-length 129 --infer-steps 30',
    capabilities: ['13B Open Video', 'CogVideoX LoRA', 'Mochi-1 Motion', 'Self-Hosted'],
  },
  {
    id: 'open-opensora-skyreels',
    name: 'Open-Sora 2.0 & SkyReels-V2',
    category: 'open_weights_video',
    license: 'Apache-2.0 / MIT',
    cost: 'ZDARMA (0 Kč)',
    repoUrl: 'https://github.com/hpcaitech/Open-Sora',
    summary:
      'Kompletně otevřený tréninkový a inferenční video stack včetně SkyReels-V2 pro nekonečné plynulé generování sekvencí bez limitu délky.',
    cliCommand: 'torchrun --standalone inference.py configs/opensora-v2/inference/sample.py',
    capabilities: ['Infinite Length', 'Open Training', 'Storyboard Sync', 'Zero API Fees'],
  },
  {
    id: 'audio-whisperx-piper',
    name: 'Faster-Whisper / WhisperX + Piper & Kokoro TTS',
    category: 'audio_tts_asr',
    license: 'MIT',
    cost: 'ZDARMA (0 Kč)',
    repoUrl: 'https://github.com/SYSTRAN/faster-whisper',
    summary:
      '100% bezplatné lokální rozpoznávání české řeči na úroveň slov (word-level timestamps) + lokální TTS syntéza v češtině bez limitu znaků.',
    cliCommand: 'whisperx audio_cz.wav --model large-v3 --language cs --output_format json',
    capabilities: ['Word Timestamps', 'Czech Diacritics', 'Offline TTS', '0 Kč provoz'],
  },
  {
    id: 'compositor-comfy-ffmpeg',
    name: 'ComfyUI + MoviePy 2.x + FFmpeg +faststart',
    category: 'compositor',
    license: 'GPL / MIT',
    cost: 'ZDARMA (0 Kč)',
    repoUrl: 'https://github.com/comfyanonymous/ComfyUI',
    summary:
      'Vizuální node pipeline pro bezplatné řetězení FLUX 3 Dev -> Wan 2.2 -> RIFE 60fps -> MoviePy 2.x titulků do produkčního MP4.',
    cliCommand: 'ffmpeg -i raw.mp4 -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920" -movflags +faststart out.mp4',
    capabilities: ['Node Workflows', 'RIFE 60 FPS', 'Burn-In Captions', 'Production MP4'],
  },
];

export function runOsintHarvestPipeline(input: OsintHarvestInput): OsintHarvestResult {
  const query = input.targetQuery.trim() || 'AI video automatizace a český Shorts humor';
  const durationSec = Math.max(10, Math.min(25, Math.round(input.durationSec || 15)));
  const platform = input.platform || 'YouTube Shorts';
  const hookWindowEnd = 2.0;
  const setupEnd = Math.round((hookWindowEnd + (durationSec - hookWindowEnd) * 0.34) * 10) / 10;
  const escEnd = Math.round((setupEnd + (durationSec - hookWindowEnd) * 0.36) * 10) / 10;

  const cleanSeries = query
    .split(/\s+/)
    .slice(0, 3)
    .join(' ')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim() || 'Omniframe CZ';

  const sanitizedUrl = input.sourceUrl?.trim();

  return {
    harvestedAt: new Date().toISOString(),
    query,
    ...(sanitizedUrl ? { sourceUrl: sanitizedUrl } : {}),
    platform,
    licenseSafety:
      'OSINT Metadata & Creative Commons Audit · Původní zvuk odstraněn, 100% autorský CZ komentář (YPP ≥ 92).',
    recommendedPipeline:
      'yt-dlp OSINT -> PySceneDetect (střihy) -> wedikcz/Omniframe (multi-frame klíče) -> Wan 2.2 / LTX-2.5 (0 Kč) -> wedikcz/video MoviePy 2.x (+faststart)',
    detectedHooks: [
      `0.0–2.0s: Vizuální kontrast na téma "${query.slice(0, 42)}" s okamžitým střihem`,
      '2.0–6.5s: OSINT datový kontext z komentářů a reálného publika bez vaty',
      '6.5–11.5s: Eskalace problému s anti-fingerprint micro-zoomem 1.08×',
      '11.5–15.0s: Smyčková pointa zpět na snímek 0.0s pro >110% retenci',
    ],
    sceneCuts: [
      { startSec: 0, endSec: hookWindowEnd, cue: 'OSINT Hook Frame · High Contrast Close-Up' },
      { startSec: hookWindowEnd, endSec: setupEnd, cue: 'Omniframe Multi-Frame Anchor · Setup' },
      { startSec: setupEnd, endSec: escEnd, cue: 'Dynamic Camera Push-In · Escalation' },
      { startSec: escEnd, endSec: durationSec, cue: 'Loop Bridge · YPP Safe Subtitles y=1320' },
    ],
    omniframePrompt: `Vertical 9:16 1080x1920 cinematic sequence via wedikcz/Omniframe + Wan 2.2 open-weights: ${query}. Dynamic dolly-in lighting, crisp foreground separation for Czech kinetic captions, zero watermarks, seamless final frame loop.`,
    titanCoreSeed: {
      seriesName: `${cleanSeries} CZ`,
      visualDescription: `${query} (OSINT extrakce + Omniframe multi-frame kompozice, 9:16)`,
      durationSec,
      humorStyle: 'suchý český sarkasmus s rychlou OSINT pointou',
    },
    cliPipelineCommands: [
      `yt-dlp --dump-single-json --skip-download "${sanitizedUrl || `ytsearch3:${query}`}" > ./tmp/osint_meta.json`,
      'scenedetect -i ./tmp/source.mp4 detect-content list-scenes -o ./tmp/scenes.csv',
      'python3 scripts/render_ypp_safe.py --manifest ./tmp/titan_manifest.json --output ./storage/omniframe_ypp.mp4 --mock',
    ],
  };
}
