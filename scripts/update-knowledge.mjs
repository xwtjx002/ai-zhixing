#!/usr/bin/env node
/**
 * 生成每日知识库数据 public/data/knowledge.json
 *
 * 1. 读取人工策展的知识条目与每日一练题库
 * 2. 按日期轮换，保证每天打开看到的内容不同
 * 3. 如果配置了模型密钥，再让大模型补 2 条新知识 + 1 道新题，
 *    结果累积在 knowledge.json 里（不污染人工策展文件），知识库因此每天真的在长
 *
 * 不配密钥也能跑：只是没有新增条目，内容照常按日期轮换。
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { resolveModelRequest } from './update-news.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const curatedPath = join(root, 'scripts', 'curated-knowledge.json');
const outPath = join(root, 'public', 'data', 'knowledge.json');

const MAX_GENERATED_ENTRIES = 30;
const MAX_GENERATED_DRILLS = 20;
const ALLOWED_TAGS = ['概念', '工具', '方法', '避坑', '行业'];
/** 只接受官方文档域名，避免模型编造链接 */
export const ALLOWED_HOSTS = new Set([
  'docs.anthropic.com', 'code.claude.com', 'platform.openai.com', 'developers.openai.com',
  'ai.google.dev', 'antigravity.google', 'modelcontextprotocol.io', 'langchain-ai.github.io',
  'docs.dify.ai', 'dify.ai', 'www.coze.cn', 'docs.coze.cn', 'workbuddy.ai', 'openclaw.ai',
  'bailian.console.aliyun.com', 'n8n.io', 'github.com', 'www.nist.gov', 'cursor.com',
  'docs.github.com', 'www.perplexity.ai', 'crewai.com', 'openai.github.io', 'huggingface.co',
]);

/** 用日期做确定性轮换，保证同一天多次运行结果一致 */
export function dayIndex(date, modulo) {
  const epoch = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor(epoch / 86400000) % modulo;
}

export function rotate(list, offset) {
  if (list.length === 0) return [];
  const start = ((offset % list.length) + list.length) % list.length;
  return [...list.slice(start), ...list.slice(0, start)];
}

export function normalizeTitle(value) {
  return String(value).replace(/[\s\p{P}]/gu, '').toLowerCase();
}

export function isValidUrl(url) {
  if (typeof url !== 'string' || !url.startsWith('https://')) return false;
  try {
    return ALLOWED_HOSTS.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

export function isValidEntry(entry) {
  return Boolean(
    entry
    && typeof entry.title === 'string' && entry.title.length >= 6 && entry.title.length <= 40
    && typeof entry.body === 'string' && entry.body.length >= 40 && entry.body.length <= 300
    && ALLOWED_TAGS.includes(entry.tag)
    && typeof entry.source === 'string' && entry.source.length >= 2 && entry.source.length <= 30
    && isValidUrl(entry.url),
  );
}

export function isValidDrill(drill) {
  return Boolean(
    drill
    && typeof drill.question === 'string' && drill.question.length >= 10 && drill.question.length <= 120
    && typeof drill.hint === 'string' && drill.hint.length >= 4
    && typeof drill.answer === 'string' && drill.answer.length >= 20,
  );
}

/** 合并新增内容并按标题去重，保留最近的一批 */
export function mergeGenerated(curated, generated, previous, max, idPrefix, keyField) {
  const seen = new Set(curated.map((item) => normalizeTitle(item[keyField])));
  return [...generated, ...previous]
    .filter((item) => {
      const key = normalizeTitle(item[keyField]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, max);
}

async function readJson(path, fallback) {
  if (!existsSync(path)) return fallback;
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return fallback;
  }
}

/** 让大模型补当天的新知识与新题，失败就静默跳过 */
async function generateDaily(knownTitles, knownQuestions, date, env = process.env, fetchImpl = fetch) {
  const request = resolveModelRequest(env);
  if (!request) return { entries: [], drills: [] };
  const prompt = [
    '你是中文 AI 学习内容编辑。请输出 2 条「今日知识」和 1 道「每日一练」，用于给初学者到进阶者自学。',
    '要求：全部简体中文；内容必须可执行、能落地，禁止空话；不得编造数字、版本号或价格；',
    '每条知识的 url 必须来自下列官方文档域名之一：' + [...ALLOWED_HOSTS].join('、') + '。',
    '返回 JSON：{"entries":[{"title":"12到40字标题","body":"40到300字正文，讲清是什么、怎么做、注意什么","tag":"概念|工具|方法|避坑|行业","source":"文档或机构名称","url":"https://..."}],"drills":[{"question":"一道需要动脑的实操题","hint":"一句提示","answer":"40字以上答案"}]}',
    '已有标题，不要重复：' + JSON.stringify(knownTitles.slice(0, 40)),
    '已有题目，不要重复：' + JSON.stringify(knownQuestions.slice(0, 20)),
    `今天是 ${date.toISOString().slice(0, 10)}。`,
  ].join('\n');

  try {
    const response = await fetchImpl(request.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${request.apiKey}`, 'User-Agent': 'AI-Zhixing-Knowledge-Bot/1.0' },
      body: JSON.stringify({ model: request.model, temperature: 0.3, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok) throw new Error(`接口返回 ${response.status}`);
    const result = await response.json();
    const parsed = JSON.parse(result.choices?.[0]?.message?.content ?? '{}');
    const stamp = date.toISOString().slice(0, 10);
    const entries = (Array.isArray(parsed.entries) ? parsed.entries : [])
      .filter(isValidEntry)
      .slice(0, 2)
      .map((entry, index) => ({
        id: `gen-${stamp}-${index + 1}`,
        title: entry.title.trim(),
        body: entry.body.trim(),
        tag: entry.tag,
        source: entry.source.trim(),
        url: entry.url.trim(),
        date: stamp,
      }));
    const drills = (Array.isArray(parsed.drills) ? parsed.drills : [])
      .filter(isValidDrill)
      .slice(0, 1)
      .map((drill, index) => ({
        id: `gdr-${stamp}-${index + 1}`,
        question: drill.question.trim(),
        hint: drill.hint.trim(),
        answer: drill.answer.trim(),
      }));
    return { entries, drills };
  } catch (error) {
    console.warn(`今日新增生成失败，沿用已有内容：${error.message}`);
    return { entries: [], drills: [] };
  }
}

export { generateDaily };

async function main() {
  const curated = await readJson(curatedPath, { entries: [], drills: [] });
  const curatedEntries = Array.isArray(curated.entries) ? curated.entries : [];
  const curatedDrills = Array.isArray(curated.drills) ? curated.drills : [];
  if (curatedEntries.length === 0 || curatedDrills.length === 0) {
    throw new Error('curated-knowledge.json 内容为空，未生成 knowledge.json');
  }

  const previous = await readJson(outPath, { entries: [], drills: [] });
  const previousGeneratedEntries = (Array.isArray(previous.entries) ? previous.entries : [])
    .filter((entry) => typeof entry?.id === 'string' && entry.id.startsWith('gen-'));
  const previousGeneratedDrills = (Array.isArray(previous.drills) ? previous.drills : [])
    .filter((drill) => typeof drill?.id === 'string' && drill.id.startsWith('gdr-'));

  const now = new Date();
  const generated = await generateDaily(
    [...curatedEntries, ...previousGeneratedEntries].map((entry) => entry.title),
    [...curatedDrills, ...previousGeneratedDrills].map((drill) => drill.question),
    now,
  );

  const allGeneratedEntries = mergeGenerated(curatedEntries, generated.entries, previousGeneratedEntries, MAX_GENERATED_ENTRIES, 'gen-', 'title');
  const allGeneratedDrills = mergeGenerated(curatedDrills, generated.drills, previousGeneratedDrills, MAX_GENERATED_DRILLS, 'gdr-', 'question');

  const mergedEntries = [...curatedEntries, ...allGeneratedEntries];
  const mergedDrills = [...curatedDrills, ...allGeneratedDrills];
  const offset = dayIndex(now, Math.max(mergedEntries.length, mergedDrills.length));

  const payload = {
    generatedAt: now.toISOString(),
    seed: offset,
    entries: rotate(mergedEntries, offset),
    drills: rotate(mergedDrills, offset),
  };

  await writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(
    `knowledge.json 已生成：策展 ${curatedEntries.length} + 新增 ${allGeneratedEntries.length} 条知识，策展 ${curatedDrills.length} + 新增 ${allGeneratedDrills.length} 道题，seed=${offset}`,
  );
}

const isDirectRun = process.argv[1] && join(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) main().catch((error) => { console.error(error.message); process.exitCode = 1; });
