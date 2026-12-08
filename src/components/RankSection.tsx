import { Award, Check, ChevronRight, Lock, ShieldCheck, Target, Trophy, X } from 'lucide-react';
import { rankTiers } from '../data/ranks';
import type { RankTier, RoadmapStage } from '../types';

interface RankSectionProps {
  stages: RoadmapStage[];
  completedTasks: string[];
  deliveredProjects: string[];
  readAgents: string[];
  xp: number;
  onJump: (href: string) => void;
}

export function RankSection({ stages, completedTasks, deliveredProjects, readAgents, xp, onJump }: RankSectionProps) {
  const doneSet = new Set(completedTasks);
  const projectSet = new Set(deliveredProjects);

  const practiceDone = stages.reduce(
    (sum, stage) => sum + stage.tasks.filter((task) => task.tier === '实战' && doneSet.has(task.id)).length,
    0,
  );
  const stageCleared = (id: string) => {
    const stage = stages.find((entry) => entry.id === id);
    return Boolean(stage && stage.tasks.every((task) => doneSet.has(task.id)));
  };

  /** 四项门槛逐条判定 */
  const gateState = (tier: RankTier) => {
    const xpOk = xp >= tier.minXp;
    const stagesOk = tier.requireStages.every(stageCleared);
    const practiceOk = practiceDone >= tier.requirePractice;
    const projectsOk = projectSet.size >= tier.requireProjects;
    return {
      xpOk,
      stagesOk,
      practiceOk,
      projectsOk,
      all: xpOk && stagesOk && practiceOk && projectsOk,
      missingStages: tier.requireStages.filter((id) => !stageCleared(id)),
    };
  };

  let current = rankTiers[0];
  for (const tier of rankTiers) if (gateState(tier).all) current = tier;
  const next = rankTiers.find((tier) => tier.level === current.level + 1);
  const nextGate = next ? gateState(next) : null;
  const maxXp = rankTiers[rankTiers.length - 1].minXp;
  const overallPercent = Math.min(100, Math.round((xp / maxXp) * 100));

  const groups = ['入门', '进阶', '精通', '大神'] as const;

  return (
    <section className="content-section rank-section section-shell reveal" id="rank">
      <div className="section-heading split-heading">
        <div>
          <div className="eyebrow"><span>06</span>段位进阶</div>
          <h2 className="glitch-heading" data-text="从入门到大神，每一级都能量化。">从入门到大神，<br />每一级都能量化。</h2>
        </div>
        <div className="section-heading-aside">
          <p>段位不是靠感觉给的。每升一级都要同时满足四道门槛：XP 达标、阶段通关、实战任务数够、阶段作品验收够。全部用数字卡死，做不到就是没到。</p>
          <div className="rank-summary">
            <div className="rank-summary-current">
              <span className="rank-summary-code">{current.code}</span>
              <strong>{current.title}</strong>
              <small>{current.group}段 · 第 {current.step} 级</small>
            </div>
            <div className="rank-summary-stats">
              <div><span>累计 XP</span><strong>{xp}</strong><small>/ {maxXp}</small></div>
              <div><span>实战任务</span><strong>{practiceDone}</strong><small>/ 16</small></div>
              <div><span>已验收作品</span><strong>{projectSet.size}</strong><small>/ 6</small></div>
              <div><span>已跑通教程</span><strong>{readAgents.length}</strong><small>/ 20</small></div>
            </div>
            <div className="rank-overall-bar"><i style={{ width: `${overallPercent}%` }} /></div>
          </div>
        </div>
      </div>

      {next && nextGate && (
        <div className="rank-next-card" data-tilt="5" data-accent={next.accent}>
          <div className="rank-next-head">
            <span className="rank-next-label"><Target size={15} />下一段位</span>
            <h3>{next.code} · {next.title}</h3>
            <span className="rank-next-group">{next.group}段 · 第 {next.step} 级</span>
          </div>
          <div className="rank-gates">
            <div className={`rank-gate ${nextGate.xpOk ? 'ok' : 'todo'}`}>
              <span className="rank-gate-icon">{nextGate.xpOk ? <Check size={15} /> : <X size={15} />}</span>
              <div>
                <strong>累计 XP ≥ {next.minXp}</strong>
                <small>当前 {xp}，{nextGate.xpOk ? '已达标' : `还差 ${next.minXp - xp}`}</small>
              </div>
            </div>
            <div className={`rank-gate ${nextGate.stagesOk ? 'ok' : 'todo'}`}>
              <span className="rank-gate-icon">{nextGate.stagesOk ? <Check size={15} /> : <X size={15} />}</span>
              <div>
                <strong>通关 {next.requireStages.length} 个阶段</strong>
                <small>
                  {nextGate.stagesOk
                    ? '全部通关'
                    : `还差：${nextGate.missingStages.map((id) => stages.find((s) => s.id === id)?.title ?? id).join('、')}`}
                </small>
              </div>
            </div>
            <div className={`rank-gate ${nextGate.practiceOk ? 'ok' : 'todo'}`}>
              <span className="rank-gate-icon">{nextGate.practiceOk ? <Check size={15} /> : <X size={15} />}</span>
              <div>
                <strong>实战任务 ≥ {next.requirePractice} 个</strong>
                <small>当前 {practiceDone}，{nextGate.practiceOk ? '已达标' : `还差 ${next.requirePractice - practiceDone}`}</small>
              </div>
            </div>
            <div className={`rank-gate ${nextGate.projectsOk ? 'ok' : 'todo'}`}>
              <span className="rank-gate-icon">{nextGate.projectsOk ? <Check size={15} /> : <X size={15} />}</span>
              <div>
                <strong>验收作品 ≥ {next.requireProjects} 个</strong>
                <small>当前 {projectSet.size}，{nextGate.projectsOk ? '已达标' : `还差 ${next.requireProjects - projectSet.size}`}</small>
              </div>
            </div>
          </div>
          <div className="rank-exam">
            <span className="rank-exam-label"><Trophy size={15} />段位考核（实操）</span>
            <p>{next.exam}</p>
            <span className="rank-exam-deliverable"><ShieldCheck size={14} />交付物：{next.examDeliverable}</span>
          </div>
          <div className="rank-next-foot">
            <span className="rank-perk"><Award size={14} />解锁能力：{next.perk}</span>
            <button type="button" className="button button-primary button-small" onClick={() => onJump('#roadmap')}>
              去学习路径拿分<ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      <div className="rank-ladder">
        {groups.map((group) => (
          <div className="rank-group" key={group} data-group={group}>
            <div className="rank-group-head">
              <strong>{group}</strong>
              <small>{rankTiers.filter((tier) => tier.group === group).map((tier) => tier.title).join(' → ')}</small>
            </div>
            <div className="rank-group-tiers">
              {rankTiers.filter((tier) => tier.group === group).map((tier) => {
                const gate = gateState(tier);
                const isCurrent = tier.id === current.id;
                const isPassed = tier.level <= current.level;
                return (
                  <div
                    key={tier.id}
                    className={`rank-tier ${isCurrent ? 'current' : ''} ${isPassed ? 'passed' : 'locked'}`}
                    data-accent={tier.accent}
                    data-tilt="10"
                  >
                    <div className="rank-tier-head">
                      <span className="rank-tier-level">LV.{tier.level}</span>
                      <span className="rank-tier-code">{tier.code.replace(/^LV\.\d+\s+/, '')}</span>
                      {isCurrent && <span className="rank-tier-badge">当前</span>}
                      {!isPassed && <Lock size={14} className="rank-tier-lock" />}
                    </div>
                    <h4>{tier.title}</h4>
                    <ul className="rank-tier-reqs">
                      <li className={gate.xpOk ? 'ok' : 'todo'}>XP ≥ {tier.minXp}</li>
                      <li className={gate.stagesOk ? 'ok' : 'todo'}>通关 {tier.requireStages.length} 阶段</li>
                      <li className={gate.practiceOk ? 'ok' : 'todo'}>实战 ≥ {tier.requirePractice}</li>
                      <li className={gate.projectsOk ? 'ok' : 'todo'}>作品 ≥ {tier.requireProjects}</li>
                    </ul>
                    <p className="rank-tier-exam"><b>考核</b>{tier.exam}</p>
                    <p className="rank-tier-perk"><b>解锁</b>{tier.perk}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
