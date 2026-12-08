import { useState } from 'react';
import { ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, Check, CircleDollarSign, ShieldAlert, Target, Users } from 'lucide-react';
import type { MonetizationRoute } from '../types';

interface MonetizationSectionProps { routes: MonetizationRoute[]; onSelect: (route: MonetizationRoute) => void }

export function MonetizationSection({ routes, onSelect }: MonetizationSectionProps) {
  const [activeId, setActiveId] = useState(routes[0].id);
  const active = routes.find((route) => route.id === activeId)!;
  return (
    <section className="monetization-wrap reveal" id="monetization">
      <div className="content-section section-shell">
        <div className="section-heading split-heading">
          <div><div className="eyebrow"><span>07</span>AI 变现</div><h2>先卖出去，<br />再谈“被动收入”。</h2></div>
          <div className="section-heading-aside"><p>从你已经理解的行业出发，用一个小交付物验证付费。没有“躺赚”话术，只有访谈、样品、报价与验收。</p><span className="section-mini-note"><Target size={15} />先验证客户，再投入开发</span></div>
        </div>
        <div className="monetization-layout">
          <div className="route-tabs" role="tablist" aria-label="选择 AI 变现路线">{routes.map((route) => <button role="tab" aria-selected={route.id === active.id} className={route.id === active.id ? 'active' : ''} key={route.id} onClick={() => setActiveId(route.id)}><span>{route.number}</span><div><h3>{route.title}</h3><p>{route.tagline}</p></div><ArrowUpRight size={19} /></button>)}</div>
          <div className="route-preview" role="tabpanel" data-tilt="3">
            <div className="route-preview-top"><span>商业验证路线 / {active.number}</span><BadgeCheck size={23} /></div><h3>{active.title}</h3><p className="route-tagline">{active.tagline}</p>
            <div className="route-meta"><div><Users size={17} /><span>适合谁</span><p>{active.bestFor}</p></div><div><CalendarDays size={17} /><span>验证周期</span><p>{active.validationCycle}</p></div><div><CircleDollarSign size={17} /><span>启动成本</span><p>{active.startCost}</p></div></div>
            <div className="deliverable-box"><span>最小交付物</span><ul>{active.deliverables.map((item) => <li key={item}><Check size={15} />{item}</li>)}</ul></div>
            <div className="first-step"><span>第一步 / {active.steps[0].day}</span><h4>{active.steps[0].title}</h4><p>{active.steps[0].description}</p></div>
            <div className="trial-price"><strong>试点报价实验</strong><p>{active.trialPrice}</p></div>
            <button className="button button-light" onClick={() => onSelect(active)}>查看完整 {active.validationCycle}计划<ArrowRight size={17} /></button>
          </div>
        </div>
        <div className="monetization-warning"><ShieldAlert size={19} /><p><strong>关于案例与收益：</strong>公开企业案例只用于验证需求和方法，不代表个人收入。报价是用于测试市场的建议区间，不是定价标准或收益承诺。先确认合同、版权、数据保护与纳税义务。</p></div>
      </div>
    </section>
  );
}
