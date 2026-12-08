import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Calculator, Check, ChevronRight, Clock3, Copy, ExternalLink, FlaskConical, ShieldCheck, Wrench } from 'lucide-react';
import { caseStudies } from '../data/content';
import { calculateRoi } from '../lib/utils';
import { LinkChips } from './LinkChips';
import type { Workflow } from '../types';

interface WorkflowSectionProps { workflows: Workflow[]; onSelect: (workflow: Workflow) => void; onCopy: (text: string) => void; onJump: (href: string) => void }

export function WorkflowSection({ workflows, onSelect, onCopy, onJump }: WorkflowSectionProps) {
  const [activeId, setActiveId] = useState(workflows[0].id);
  const active = workflows.find((item) => item.id === activeId)!;
  const [volume, setVolume] = useState(300);
  const [minutes, setMinutes] = useState(12);
  const [rate, setRate] = useState(40);
  const [hourlyCost, setHourlyCost] = useState(60);
  const [toolCost, setToolCost] = useState(300);
  const roi = useMemo(() => calculateRoi(volume, minutes, rate, hourlyCost, toolCost), [volume, minutes, rate, hourlyCost, toolCost]);

  return (
    <section className="content-section workflows-section section-shell reveal" id="workflows">
      <div className="section-heading split-heading">
        <div><div className="eyebrow"><span>04</span>降本增效</div><h2>别问 AI 能做什么，<br />先看哪里在重复。</h2></div>
        <div className="section-heading-aside"><p>从高频、低风险、可验收的任务开始。每条教程都有操作步骤、交付物、提示词和效果指标。</p><span className="section-mini-note"><FlaskConical size={15} />先做小试点，再扩大自动化</span></div>
      </div>
      <div className="workflow-explorer">
        <div className="workflow-tabs" role="tablist" aria-label="选择工作流教程">
          {workflows.map((workflow) => <button role="tab" aria-selected={active.id === workflow.id} className={active.id === workflow.id ? 'active' : ''} key={workflow.id} onClick={() => setActiveId(workflow.id)}><span>{workflow.number}</span><div><h3>{workflow.title}</h3><p>{workflow.subtitle}</p></div><ChevronRight size={19} /></button>)}
        </div>
        <div className="workflow-preview" role="tabpanel">
          <div className="workflow-preview-head"><div><span>{active.level}</span><span><Clock3 size={14} />{active.duration}</span></div><Wrench size={25} /></div>
          <h3>{active.title}</h3><p>{active.description}</p>
          <div className="tool-list">{active.tools.map((tool) => <span key={tool}>{tool}</span>)}</div>
          <div className="mini-steps">{active.steps.slice(0, 3).map((step, index) => <div key={step.title}><span>{index + 1}</span><div><strong>{step.title}</strong><p>{step.description}</p></div></div>)}</div>
          <div className="workflow-outcome"><Check size={18} /><p><strong>试点验收：</strong>{active.outcome}</p></div>
          {active.links && active.links.length > 0 && <LinkChips links={active.links} onJump={onJump} compact />}
          <div className="workflow-preview-actions"><button className="button button-primary" onClick={() => onSelect(active)}>查看完整 {active.steps.length} 步教程<ArrowRight size={17} /></button><button className="button button-outline" onClick={() => onCopy(active.prompt)}><Copy size={16} />复制提示词</button></div>
        </div>
      </div>
      <div className="roi-panel" data-accent="cyan">
        <div className="roi-intro"><div className="eyebrow eyebrow-light"><Calculator size={15} />ROI 小工具</div><h3>这个流程，<br />值不值得自动化？</h3><p>输入你的真实数据，估算每月可释放的工时。计算采用保守的“有效自动化率”，不把生成时间直接等同于现金收益。</p><div className="roi-formula">月节省工时 = 月任务量 × 单任务分钟 × 有效自动化率 ÷ 60</div></div>
        <div className="roi-calculator">
          <div className="roi-inputs">
            <RoiInput label="每月任务量" value={volume} min={0} max={100000} unit="次" onChange={setVolume} />
            <RoiInput label="单次人工耗时" value={minutes} min={0} max={1440} unit="分钟" onChange={setMinutes} />
            <RoiInput label="有效自动化率" value={rate} min={0} max={100} unit="%" onChange={setRate} />
            <RoiInput label="综合小时成本" value={hourlyCost} min={0} max={10000} unit="元" onChange={setHourlyCost} />
            <RoiInput label="每月工具成本" value={toolCost} min={0} max={1000000} unit="元" onChange={setToolCost} />
          </div>
          <div className="roi-results"><div><span>每月可释放</span><strong>{roi.savedHours}<small>小时</small></strong><p>约 {roi.releasedDays} 个 8 小时工作日</p></div><div><span>估算月度净收益</span><strong className={roi.netSavings < 0 ? 'negative' : ''}>¥ {roi.netSavings.toLocaleString('zh-CN')}</strong><p>已扣除 ¥{toolCost.toLocaleString('zh-CN')} 工具成本</p></div></div>
          <p className="roi-disclaimer">仅为流程测算，不是财务建议。净收益为释放工时的理论价值，不代表可直接减少的现金支出。</p>
        </div>
      </div>
      <PublicCases />
    </section>
  );
}

function RoiInput({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (value: number) => void }) {
  return <label className="roi-input"><span>{label}</span><div><input type="number" min={min} max={max} value={value} onChange={(event) => onChange(Math.min(max, Math.max(min, Number(event.target.value))))} /><small>{unit}</small></div></label>;
}

function PublicCases() {
  const [activeId, setActiveId] = useState(caseStudies[0].id);
  const active = caseStudies.find((item) => item.id === activeId)!;
  return <div className="public-cases">
    <div className="case-heading"><div><span>PUBLIC CASE FILES</span><h3>公开案例，不讲故事会。</h3></div><p><ShieldCheck size={16} />所有数字均来自所列公开材料，并保留适用边界。</p></div>
    <div className="case-layout">
      <div className="case-tabs">{caseStudies.map((item) => <button key={item.id} className={item.id === active.id ? 'active' : ''} onClick={() => setActiveId(item.id)}><span>{item.industry}</span><h4>{item.company}</h4><ArrowUpRight size={18} /></button>)}</div>
      <div className="case-detail"><div className="case-detail-top"><span>案例拆解 / {active.industry}</span><a href={active.source} target="_blank" rel="noreferrer" aria-label={active.sourceLabel}><ExternalLink size={18} /></a></div><h4>{active.title}</h4><p>{active.summary}</p><div className="case-stats">{active.stats.map((stat) => <div key={stat.label} data-tilt="14"><strong>{stat.value}</strong><span>{stat.label}</span></div>)}</div><div className="case-lessons">{active.lessons.map((lesson) => <span key={lesson}><Check size={14} />{lesson}</span>)}</div><div className="case-caveat"><strong>适用边界</strong><p>{active.caveat}</p></div><a className="text-link" href={active.source} target="_blank" rel="noreferrer">{active.sourceLabel}<ArrowUpRight size={15} /></a></div>
    </div>
  </div>;
}
