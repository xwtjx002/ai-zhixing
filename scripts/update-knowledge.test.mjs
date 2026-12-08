import { describe, expect, it } from 'vitest';
import { dayIndex, generateDaily, isValidDrill, isValidEntry, isValidUrl, mergeGenerated, normalizeTitle, rotate } from './update-knowledge.mjs';

describe('知识库生成脚本', () => {
  it('按日期轮换不丢条目且结果确定', () => {
    const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const first = rotate(list, dayIndex(new Date('2026-12-08T00:00:00Z'), list.length));
    const second = rotate(list, dayIndex(new Date('2026-12-08T23:59:59Z'), list.length));
    expect(first).toEqual(second);
    expect(first).toHaveLength(3);
    expect(new Set(first.map((item) => item.id)).size).toBe(3);
  });

  it('不同日期得到不同顺序', () => {
    const list = Array.from({ length: 5 }, (_, index) => ({ id: String(index) }));
    const a = rotate(list, dayIndex(new Date('2026-12-08T00:00:00Z'), 5));
    const b = rotate(list, dayIndex(new Date('2026-12-09T00:00:00Z'), 5));
    expect(a).not.toEqual(b);
  });

  it('只接受官方文档域名的链接', () => {
    expect(isValidUrl('https://docs.anthropic.com/en/docs')).toBe(true);
    expect(isValidUrl('https://modelcontextprotocol.io/')).toBe(true);
    expect(isValidUrl('https://example.com/fake')).toBe(false);
    expect(isValidUrl('http://docs.anthropic.com/')).toBe(false);
    expect(isValidUrl('not-a-url')).toBe(false);
  });

  it('校验新增知识条目的字段与长度', () => {
    const good = { title: '给智能体设步数上限', body: '没有步数上限的智能体迟早陷入循环，反复调用同一个工具直到额度耗尽。实现上在状态里维护已执行步数，超过上限强制走结束节点。', tag: '避坑', source: 'LangGraph 文档', url: 'https://langchain-ai.github.io/langgraph/' };
    expect(isValidEntry(good)).toBe(true);
    expect(isValidEntry({ ...good, tag: '随便' })).toBe(false);
    expect(isValidEntry({ ...good, url: 'https://evil.example.com' })).toBe(false);
    expect(isValidEntry({ ...good, body: '太短' })).toBe(false);
    expect(isValidEntry(null)).toBe(false);
  });

  it('校验每日一练的字段与长度', () => {
    const good = { question: '智能体陷入死循环反复调同一个工具，怎么修？', hint: '状态里少了什么', answer: '没设步数上限。在状态里维护已执行步数，超过上限强制走结束节点，同时给工具调用加失败重试上限。' };
    expect(isValidDrill(good)).toBe(true);
    expect(isValidDrill({ ...good, answer: '太短' })).toBe(false);
    expect(isValidDrill({ ...good, question: '短' })).toBe(false);
  });

  it('合并新增内容时按标题去重并限制数量', () => {
    const curated = [{ title: '已有条目' }];
    const generated = [{ title: '已有条目' }, { title: '新增条目' }];
    const previous = [{ title: '新增条目' }, { title: '更早的条目' }];
    const merged = mergeGenerated(curated, generated, previous, 2, 'gen-', 'title');
    expect(merged.map((item) => item.title)).toEqual(['新增条目', '更早的条目']);
    expect(normalizeTitle('标题，含 标点！')).toBe('标题含标点');
  });

  it('没有模型密钥时不生成新增内容', async () => {
    const result = await generateDaily([], [], new Date('2026-12-08T00:00:00Z'), {}, fetch);
    expect(result).toEqual({ entries: [], drills: [] });
  });

  it('模型返回非法内容时全部丢弃', async () => {
    const fetchImpl = async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: JSON.stringify({ entries: [{ title: '短', body: '短', tag: '方法', source: 'x', url: 'https://example.com' }], drills: [{ question: '短', hint: '短', answer: '短' }] }) } }] }),
    });
    const result = await generateDaily([], [], new Date('2026-12-08T00:00:00Z'), { OPENAI_API_KEY: 'test', OPENAI_MODEL: 'test-model' }, fetchImpl);
    expect(result.entries).toEqual([]);
    expect(result.drills).toEqual([]);
  });

  it('模型返回合法内容时保留并补齐字段', async () => {
    const fetchImpl = async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: JSON.stringify({
        entries: [{ title: '给智能体设步数上限', body: '没有步数上限的智能体迟早陷入循环，反复调用同一个工具直到额度耗尽。实现上在状态里维护已执行步数，超过上限强制走结束节点。', tag: '避坑', source: 'LangGraph 文档', url: 'https://langchain-ai.github.io/langgraph/' }],
        drills: [{ question: '智能体陷入死循环反复调同一个工具，怎么修？', hint: '状态里少了什么', answer: '没设步数上限。在状态里维护已执行步数，超过上限强制走结束节点，同时给工具调用加失败重试上限。' }],
      }) } }] }),
    });
    const result = await generateDaily([], [], new Date('2026-12-08T00:00:00Z'), { OPENAI_API_KEY: 'test', OPENAI_MODEL: 'test-model' }, fetchImpl);
    expect(result.entries).toHaveLength(1);
    expect(result.entries[0].id).toBe('gen-2026-12-08-1');
    expect(result.entries[0].date).toBe('2026-12-08');
    expect(result.drills).toHaveLength(1);
    expect(result.drills[0].id).toBe('gdr-2026-12-08-1');
  });
});
