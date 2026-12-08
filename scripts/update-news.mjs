import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = path.join(ROOT, 'public', 'data', 'news.json');
const CURATED = path.join(ROOT, 'scripts', 'curated-news.json');
const MAX_ITEMS = 24;
const REQUEST_TIMEOUT = 15000;
const sources = [
  { name: 'OpenAI', feed: 'https://openai.com/news/rss.xml', category: '大模型' },
  { name: 'Google Research', feed: 'https://research.google/blog/rss/', category: '大模型' },
  { name: 'Google DeepMind', feed: 'https://deepmind.google/blog/rss.xml', category: '大模型' },
  { name: 'Hugging Face', feed: 'https://huggingface.co/blog/feed.xml', category: '开源生态' },
  { name: 'Microsoft AI', feed: 'https://blogs.microsoft.com/feed/', category: '行业应用' },
  { name: 'NVIDIA AI', feed: 'https://blogs.nvidia.com/feed/', category: '行业应用' },
];

function decodeEntities(value = '') {
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (match, entity) => {
    if (entity[0] === '#') {
      const radix = entity[1]?.toLowerCase() === 'x' ? 16 : 10;
      const code = Number.parseInt(entity.replace(/^#x?/i, ''), radix);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return entities[entity.toLowerCase()] ?? match;
  });
}

function cleanText(value = '') {
  return decodeEntities(value)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTag(block, tag) {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i'));
  return match ? decodeEntities(match[1]).trim() : '';
}

function getLink(block) {
  const atomLink = [...block.matchAll(/<link\b[^>]*>/gi)]
    .map((match) => match[0])
    .find((tag) => !/rel=["'](?!alternate)/i.test(tag) || /rel=["']alternate["']/i.test(tag));
  const href = atomLink?.match(/href=["']([^"']+)["']/i)?.[1];
  return decodeEntities(href || getTag(block, 'link')).trim();
}

function parseFeed(xml, source) {
  const blocks = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi), ...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)].map((match) => match[1]);
  return blocks.map((block) => {
    const title = cleanText(getTag(block, 'title'));
    const url = getLink(block);
    const rawDate = getTag(block, 'pubDate') || getTag(block, 'published') || getTag(block, 'updated') || getTag(block, 'date');
    const publishedAt = new Date(rawDate);
    const summaryCandidates = [getTag(block, 'description'), getTag(block, 'content:encoded'), getTag(block, 'content'), getTag(block, 'summary')].map((value) => cleanText(value));
    const summary = (summaryCandidates.find((value) => value.length > 60) || summaryCandidates.find(Boolean) || '').slice(0, 360);
    if (!title || !url || !/^https?:\/\//i.test(url) || Number.isNaN(publishedAt.getTime())) return null;
    return {
      id: createHash('sha1').update(url).digest('hex').slice(0, 12),
      title,
      summary: summary || '原始信源未提供摘要，请打开原文了解完整内容。',
      source: source.name,
      url,
      publishedAt: publishedAt.toISOString(),
      category: categorize(title, source.category, url),
      readTime: Math.max(2, Math.min(7, Math.ceil(summary.length / 180))),
      why: `这是来自 ${source.name} 官方信源的近期更新，建议结合你的业务或学习方向判断其影响。`,
      action: '打开原文核对发布日期、适用范围与限制，再决定是否值得测试；不要仅凭标题调整业务流程。',
    };
  }).filter(Boolean);
}

function categorize(title, fallback, url = '') {
  const value = title.toLowerCase();
  if (/business\/customer-stories/.test(url) || /government|public servants/.test(value)) return '行业应用';
  if (/agent|codex|tool|workflow|智能体/.test(value)) return '智能体';
  if (/security|policy|safety|cryptograph|安全|政策/.test(value)) return '安全与政策';
  if (/open.source|hugging|qwen|开源/.test(value)) return '开源生态';
  if (/customer|enterprise|business|industry|客户|企业/.test(value)) return '行业应用';
  return fallback;
}

async function fetchSource(source) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await fetch(source.feed, {
        headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml', 'User-Agent': 'AI-Zhixing-News-Bot/1.0' },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const xml = await response.text();
      const items = parseFeed(xml, source);
      if (!items.length) throw new Error('未解析到有效条目');
      return items;
    } catch (error) {
      lastError = error;
      if (attempt === 1) await new Promise((resolve) => setTimeout(resolve, 1200));
    }
  }
  throw lastError;
}

export function resolveModelRequest(env = process.env) {
  const magpieBaseUrl = env.MAGPIE_BASE_URL?.trim().replace(/\/+$/, '');
  if (magpieBaseUrl) {
    const model = env.MAGPIE_MODEL?.trim() || env.OPENAI_MODEL?.trim();
    if (!model) throw new Error('使用 Magpie 时请设置 MAGPIE_MODEL（模型 ID 可从 GET /v1/models 获取）。');
    return {
      url: `${magpieBaseUrl}/chat/completions`,
      model,
      // 本机网关接受任意 key，用 magpie-<应用 id> 让请求按应用名称统计。
      apiKey: env.MAGPIE_GATEWAY_KEY?.trim() || 'magpie-ai-zhixing-news',
    };
  }
  const apiKey = env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;
  return {
    url: 'https://api.openai.com/v1/chat/completions',
    model: env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
    apiKey,
  };
}

export async function addChineseGuides(items, env = process.env, fetchImpl = fetch) {
  if (!items.length) return items;
  try {
    const request = resolveModelRequest(env);
    if (!request) return items;
    const sourceItems = items.map(({ id, title, summary }) => ({ id, title, summary }));
    const prompt = `你是严谨的中文 AI 编辑。根据下列公开文章标题和摘要生成学习导读，不得补充输入之外的事实或数字。返回 JSON：{\"guides\":[{\"id\":\"原ID\",\"title\":\"准确自然的中文标题\",\"summary\":\"80字内中文摘要\",\"why\":\"60字内重要性解释\",\"action\":\"60字内可执行且保守的建议\"}]}。保留专有名词；信息不足就明确说明。输入：${JSON.stringify(sourceItems)}`;
    const response = await fetchImpl(request.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${request.apiKey}`, 'User-Agent': 'AI-Zhixing-News-Bot/1.0' },
      body: JSON.stringify({ model: request.model, temperature: 0.2, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok) throw new Error(`中文导读接口返回 ${response.status}`);
    const result = await response.json();
    const content = result.choices?.[0]?.message?.content;
    const guides = JSON.parse(content).guides;
    if (!Array.isArray(guides)) throw new Error('中文导读格式不完整');
    const guideMap = new Map(guides.map((guide) => [guide.id, guide]));
    return items.map((item) => {
      const guide = guideMap.get(item.id);
      if (!guide || !guide.title || !guide.summary || !guide.why || !guide.action) return item;
      return { ...item, title: String(guide.title), summary: String(guide.summary), why: String(guide.why), action: String(guide.action) };
    });
  } catch (error) {
    console.warn(`中文导读生成失败，已保留原始摘要：${error.message}`);
    return items;
  }
}

async function main() {
  const results = await Promise.allSettled(sources.map(fetchSource));
  const items = results.flatMap((result, index) => {
    if (result.status === 'fulfilled') {
      console.log(`${sources[index].name}: ${result.value.length} 条`);
      return result.value;
    }
    console.warn(`${sources[index].name} 抓取失败：${result.reason.message}`);
    return [];
  });
  if (!items.length) {
    try { await readFile(OUTPUT, 'utf8'); console.warn('所有信源均失败，保留上一次资讯文件。'); return; }
    catch { throw new Error('所有信源均失败，且没有可保留的历史资讯。'); }
  }
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const curated = JSON.parse(await readFile(CURATED, 'utf8'));
  const allItems = [...curated, ...items];
  const unique = new Map();
  allItems.filter((item) => new Date(item.publishedAt).getTime() >= cutoff)
    .forEach((item) => { const key = item.url.replace(/[?#].*$/, '').replace(/\/$/, ''); if (!unique.has(key)) unique.set(key, item); });
  const latest = [...unique.values()]
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
    .slice(0, MAX_ITEMS);
  if (!latest.length) throw new Error('近 30 天没有有效资讯，停止覆盖历史文件。');
  const guidedItems = await addChineseGuides(latest);
  const payload = { generatedAt: new Date().toISOString(), sourceCount: sources.length, items: guidedItems };
  await mkdir(path.dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`已写入 ${guidedItems.length} 条资讯：${path.relative(ROOT, OUTPUT)}`);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) main().catch((error) => { console.error(error.message); process.exitCode = 1; });
