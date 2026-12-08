import { describe, expect, it, vi } from 'vitest';
import { addChineseGuides, resolveModelRequest } from './update-news.mjs';

const sourceItem = {
  id: 'news-1',
  title: '原始标题',
  summary: '原始摘要',
  why: '原始重要性说明',
  action: '原始行动建议',
};

function createSuccessfulFetch() {
  return vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      choices: [{
        message: {
          content: JSON.stringify({
            guides: [{ id: 'news-1', title: '中文标题', summary: '中文摘要', why: '重要性说明', action: '行动建议' }],
          }),
        },
      }],
    }),
  });
}

describe('模型请求配置', () => {
  it('未配置 Magpie 时保留 OpenAI 直连和默认模型', () => {
    expect(resolveModelRequest({ OPENAI_API_KEY: 'test-openai-key' })).toEqual({
      url: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
      apiKey: 'test-openai-key',
    });
  });

  it('未配置模型服务时不发起请求', async () => {
    const fetchImpl = vi.fn();
    const items = [sourceItem];
    await expect(addChineseGuides(items, {}, fetchImpl)).resolves.toBe(items);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('使用 Magpie OpenAI 兼容端点和本机应用标识', () => {
    expect(resolveModelRequest({
      MAGPIE_BASE_URL: 'http://127.0.0.1:3425/v1///',
      MAGPIE_MODEL: 'openai/gpt-4o-mini',
    })).toEqual({
      url: 'http://127.0.0.1:3425/v1/chat/completions',
      model: 'openai/gpt-4o-mini',
      apiKey: 'magpie-ai-zhixing-news',
    });
  });

  it('远程 Magpie 使用显式网关密钥，并优先采用 Magpie 模型', () => {
    expect(resolveModelRequest({
      MAGPIE_BASE_URL: 'https://magpie.example/v1',
      MAGPIE_MODEL: 'route/news',
      MAGPIE_GATEWAY_KEY: 'test-gateway-key',
      OPENAI_MODEL: 'gpt-4o-mini',
    })).toEqual({
      url: 'https://magpie.example/v1/chat/completions',
      model: 'route/news',
      apiKey: 'test-gateway-key',
    });
  });

  it('启用 Magpie 但缺少模型时给出明确错误', () => {
    expect(() => resolveModelRequest({ MAGPIE_BASE_URL: 'http://127.0.0.1:3425/v1' }))
      .toThrow('请设置 MAGPIE_MODEL');
  });
});

describe('Magpie 请求接入', () => {
  it('通过 Magpie 发送请求并处理中文导读', async () => {
    const fetchImpl = createSuccessfulFetch();
    const result = await addChineseGuides([sourceItem], {
      MAGPIE_BASE_URL: 'http://127.0.0.1:3425/v1',
      MAGPIE_MODEL: 'route/news',
      MAGPIE_GATEWAY_KEY: 'test-gateway-key',
    }, fetchImpl);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('http://127.0.0.1:3425/v1/chat/completions');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer test-gateway-key',
      'User-Agent': 'AI-Zhixing-News-Bot/1.0',
    });
    expect(JSON.parse(init.body).model).toBe('route/news');
    expect(result[0]).toMatchObject({ title: '中文标题', summary: '中文摘要', why: '重要性说明', action: '行动建议' });
  });

  it('Magpie 失败时保留原始内容，不切换到 OpenAI 直连', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 503 });
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const items = [sourceItem];
    try {
      const result = await addChineseGuides(items, {
        MAGPIE_BASE_URL: 'http://127.0.0.1:3425/v1',
        MAGPIE_MODEL: 'route/news',
        OPENAI_API_KEY: 'test-openai-key',
      }, fetchImpl);
      expect(result).toBe(items);
      expect(fetchImpl).toHaveBeenCalledTimes(1);
      expect(fetchImpl.mock.calls[0][0]).toBe('http://127.0.0.1:3425/v1/chat/completions');
    } finally {
      warning.mockRestore();
    }
  });
});
