import { describe, expect, it } from 'vitest';
import { calculateRoi, formatChineseDate, matchesQuery, normalizeText } from './utils';

describe('calculateRoi', () => {
  it('按有效自动化率计算释放工时和扣除工具费后的理论价值', () => {
    expect(calculateRoi(300, 12, 40, 60, 300)).toEqual({ savedHours: 24, grossSavings: 1440, netSavings: 1140, releasedDays: 3 });
  });

  it('将自动化率限制在 0 到 100，并排除负数输入', () => {
    expect(calculateRoi(100, 60, 150, 50, 0).savedHours).toBe(100);
    expect(calculateRoi(-100, -10, 40, -60, -300)).toEqual({ savedHours: 0, grossSavings: 0, netSavings: 0, releasedDays: 0 });
  });

  it('成本高于理论收益时保留负值，不隐藏亏损', () => {
    expect(calculateRoi(10, 5, 20, 50, 1000).netSavings).toBeLessThan(0);
  });
});

describe('搜索与格式化工具', () => {
  it('支持中文、英文大小写和首尾空格', () => {
    expect(matchesQuery(' rag ', '检索增强生成', 'RAG')).toBe(true);
    expect(matchesQuery('客服', '企业知识库', '智能客服')).toBe(true);
    expect(matchesQuery('不存在的词', '企业知识库')).toBe(false);
    expect(matchesQuery('', '任意内容')).toBe(true);
  });

  it('规范化搜索文本', () => {
    expect(normalizeText('  AbC中文  ')).toBe('abc中文');
  });

  it('以中文月日格式显示有效日期', () => {
    expect(formatChineseDate('2026-12-08T00:00:00.000Z')).toBe('12.08');
    expect(formatChineseDate('无效日期')).toBe('日期待确认');
  });
});
