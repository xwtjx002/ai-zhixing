import { useMemo, useState } from 'react';
import { ArrowRight, Award, Check, CheckCircle2, Circle, Clock3, Crosshair, Flag, Lock, PackageCheck, RotateCcw, Shuffle, Sparkles, Target, Zap } from 'lucide-react';
import { achievements, skillAxes } from '../data/content';
import { rankTiers } from '../data/ranks';
import { agentGuides } from '../data/agents';
import { SkillRadar } from './SkillRadar';
import { LinkChips } from './LinkChips';
import type { JumpLink, RankTier, RoadmapStage, SkillKey } from '../types';

interface RoadmapSectionProps {
  stages: RoadmapStage[];
  completedTasks: string[];
  deliveredProjects: string[];
  readAgents: string[];
  onToggleTask: (id: string) => void;
  onToggleProject: (stageId: string) => void;
  onReset: () => void;
  onNotify?: (message: string) => void;
  onJump: (href: string) => void;
  onOpenRank: () => void;
}

const emptySkills = (): Record<SkillKey, number> => ({ concept: 0, prompt: 0, workflow: 0, eval: 0, business: 0, stack: 0 });

/** 统计已完成的「实战」档任务数 */
function countPractice(stages: RoadmapStage[], doneSet: Set<string>): number {
  let count = 0;
  for (const stage of stages) for (const task of stage.tasks) if (task.tier === '实战' && doneSet.has(task.id)) count += 1;
  return count;
}

/** 统计已通关阶段数 */
function countClearedStages(stages: RoadmapStage[], doneSet: Set<string>): number {
  return stages.filter((stage) => stage.tasks.every((task) => doneSet.has(task.id))).length;
}

export function RoadmapSection({ stages, completedTasks, deliveredProjects, readAgents, onToggleTask, onToggleProject, onReset, onNotify, onJump, onOpenRank }: RoadmapSectionProps) {
  const [activeId, setActiveId] = useState(stages[0].id);
  const [hoveredTask, setHoveredTask] = useState<string | null>(null);
  const [pinnedTask, setPinnedTask] = useState<string | null>(null);
  const [dispatched, setDispatched] = useState<string | null>(null);

  const active = stages.find((stage) => stage.id === activeId)!;
  const allTasks = useMemo(() => stages.flatMap((stage) => stage.tasks), [stages]);
  const totalTasks = allTasks.length;
  const doneSet = useMemo(() => new Set(completedTasks), [completedTasks]);
  const projectSet = useMemo(() => new Set(deliveredProjects), [deliveredProjects]);
  const progress = Math.round((completedTasks.length / totalTasks) * 100);

  const { taskXp, minutes, skillValues } = useMemo(() => {
    const totals = emptySkills();
    const earned = emptySkills();
    let totalXp = 0;
    let totalMinutes = 0;
    for (const task of allTasks) {
      totals[task.skill] += task.xp;
      if (doneSet.has(task.id)) {
        earned[task.skill] += task.xp;
        totalXp += task.xp;
        totalMinutes += task.minutes;
      }
    }
    const values = emptySkills();
    for (const axis of skillAxes) values[axis.key] = totals[axis.key] ? earned[axis.key] / totals[axis.key] : 0;
    return { taskXp: totalXp, minutes: totalMinutes, skillValues: values };
  }, [allTasks, doneSet]);

  const agentXp = useMemo(
    () => agentGuides.filter((agent) => readAgents.includes(agent.id)).reduce((sum, agent) => sum + agent.xp, 0),
    [readAgents],
  );
  const xp = taskXp + agentXp;

  const practiceDone = useMemo(() => countPractice(stages, doneSet), [stages, doneSet]);
  const clearedStages = useMemo(() => countClearedStages(stages, doneSet), [stages, doneSet]);

  /** 段位判定：四项门槛全部满足才升级 */
  const rankState = useMemo(() => {
    let current: RankTier = rankTiers[0];
    let next: RankTier | undefined;
    for (let index = 0; index < rankTiers.length; index += 1) {
      const tier = rankTiers[index];
      const stagesOk = tier.requireStages.every((id) => {
        const stage = stages.find((entry) => entry.id === id);
        return Boolean(stage && stage.tasks.every((task) => doneSet.has(task.id)));
      });
      const ok = xp >= tier.minXp && stagesOk && practiceDone >= tier.requirePractice && projectSet.size >= tier.requireProjects;
      if (ok) current = tier;
      else { next = tier; break; }
    }
    return { current, next };
  }, [xp, stages, doneSet, practiceDone, projectSet]);

  const { current: rank, next: nextRank } = rankState;
  const rankProgress = nextRank ? Math.min(100, Math.round(((xp - rank.minXp) / (nextRank.minXp - rank.minXp)) * 100)) : 100;

  const unlocked = useMemo(() => new Set(achievements.filter((item) => {
    if (item.kind === 'count') return completedTasks.length >= item.threshold;
    if (item.kind === 'all') return completedTasks.length === totalTasks;
    if (item.kind === 'agent') return readAgents.length >= item.threshold;
    if (item.kind === 'agent-region') {
      const regions = new Set(agentGuides.filter((agent) => readAgents.includes(agent.id)).map((agent) => agent.region));
      return regions.size >= item.threshold;
    }
    if (item.kind === 'project') return projectSet.size >= item.threshold;
    const stage = stages.find((entry) => entry.id === item.stageId);
    return Boolean(stage && stage.tasks.every((task) => doneSet.has(task.id)));
  }).map((item) => item.id)), [completedTasks.length, totalTasks, stages, doneSet, readAgents, projectSet]);

  const stageProgress = (stage: RoadmapStage) => {
    const done = stage.tasks.filter((task) => doneSet.has(task.id)).length;
    return { done, total: stage.tasks.length, percent: Math.round((done / stage.tasks.length) * 100) };
  };

  const handleToggle = (taskId: string) => {
    const willComplete = !doneSet.has(taskId);
    onToggleTask(taskId);
    setPinnedTask(taskId);
    setDispatched((current) => (current === taskId ? null : current));
    if (!willComplete) return;
    const task = allTasks.find((entry) => entry.id === taskId);
    const stage = stages.find((entry) => entry.tasks.some((entryTask) => entryTask.id === taskId));
    const stageWillClear = stage ? stage.tasks.every((entry) => entry.id === taskId || doneSet.has(entry.id)) : false;
    if (stageWillClear) onNotify?.(`阶段通关：${stage?.title} · 去验收阶段作品`);
    else onNotify?.(`任务完成 +${task?.xp ?? 0} XP`);
  };

  const dispatch = () => {
    const remaining = allTasks.filter((task) => !doneSet.has(task.id));
    if (remaining.length === 0) { onNotify?.('全部任务已完成，去交付你的作品吧'); return; }
    const pick = remaining[Math.floor(Math.random() * remaining.length)];
    const stage = stages.find((entry) => entry.tasks.some((task) => task.id === pick.id));
    if (stage) setActiveId(stage.id);
    setPinnedTask(pick.id);
    setDispatched(pick.id);
    onNotify?.(`已派发：${pick.label}`);
    window.setTimeout(() => {
      document.getElementById(`task-${pick.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const activeProgress = stageProgress(active);
  const openTaskId = hoveredTask ?? pinnedTask;
  const activeProjectDelivered = projectSet.has(active.id);
  const activeStageCleared = activeProgress.done === activeProgress.total;

  /** 把任务的 termIds / agentIds 转成可点击的链接 */
  const taskLinks = (task: RoadmapStage['tasks'][number]): JumpLink[] => {
    const links: JumpLink[] = [...(task.links ?? [])];
    for (const termId of task.termIds ?? []) links.push({ label: `术语 · ${termId}`, href: `term:${termId}` });
    for (const agentId of task.agentIds ?? []) links.push({ label: `教程 · ${agentId}`, href: `agent:${agentId}` });
    return links;
  };

  return (
    <section className="content-section roadmap-section section-shell reveal" id="roadmap">
      <div className="section-heading split-heading">
        <div>
          <div className="eyebrow"><span>09</span>系统学习路径</div>
          <h2 className="glitch-heading" data-text="不从收藏开始，从完成开始。">不从收藏开始，<br />从完成开始。</h2>
        </div>
        <div className="section-heading-aside">
          <p>90 天、六个阶段、{totalTasks} 个可验收任务。每完成一项都会点亮能力雷达、累积 XP 并解锁成就，进度只保存在你的浏览器里。</p>
          <div className="overall-progress"><div><span style={{ width: `${progress}%` }} /></div><strong>{progress}%</strong><small>{completedTasks.length} / {totalTasks} 项</small></div>
        </div>
      </div>

      <div className="roadmap-hud">
        <button type="button" className="hud-rank" data-tilt="6" onClick={onOpenRank} aria-label={`查看段位晋升条件，当前 ${rank.title}`}>
          <span className="hud-rank-code">{rank.code}</span>
          <strong>{rank.title}</strong>
          <div className="hud-rank-bar"><i style={{ width: `${rankProgress}%` }} /></div>
          <small>{nextRank ? `距 ${nextRank.title} 还差 ${Math.max(0, nextRank.minXp - xp)} XP · 看晋升条件` : '已达最高段位 · 查看考核'}</small>
        </button>
        <div className="hud-metrics">
          <div><Zap size={15} /><span>累计 XP</span><strong>{xp}<small>任务 {taskXp} + 教程 {agentXp}</small></strong></div>
          <div><Clock3 size={15} /><span>已投入</span><strong>{minutes}<small>min</small></strong></div>
          <div><Award size={15} /><span>成就</span><strong>{unlocked.size}<small>/{achievements.length}</small></strong></div>
          <div><Target size={15} /><span>通关阶段</span><strong>{clearedStages}<small>/{stages.length}</small></strong></div>
        </div>
        <button type="button" className="hud-dispatch" onClick={dispatch}><Shuffle size={16} />随机派发一个任务<Crosshair size={15} /></button>
      </div>

      <div className="roadmap-timeline" role="tablist" aria-label="学习阶段">
        {stages.map((stage, index) => {
          const stat = stageProgress(stage);
          const done = stat.done === stat.total;
          return (
            <button
              role="tab"
              aria-selected={active.id === stage.id}
              key={stage.id}
              data-tilt="10"
              data-accent={stage.accent}
              className={`stage-card ${active.id === stage.id ? 'active' : ''} ${done ? 'done' : ''}`}
              onClick={() => { setActiveId(stage.id); setPinnedTask(null); setHoveredTask(null); }}
            >
              <span className="stage-card-scan" aria-hidden="true" />
              <div className="timeline-marker" style={{ '--ring': `${stat.percent * 3.6}deg` } as React.CSSProperties}>
                {done ? <Check size={15} /> : <span>{index + 1}</span>}
              </div>
              <span className="stage-code">{stage.codename}</span>
              <span className="stage-rank-tag">{stage.rank}</span>
              <span className="stage-days">{stage.days}</span>
              <h3>{stage.title}</h3>
              <p>{stage.subtitle}</p>
              <div className="stage-mini-progress"><i style={{ width: `${stat.percent}%` }} /></div>
              <small className="stage-count">{stat.done}/{stat.total} 任务 · {stat.percent}%</small>
            </button>
          );
        })}
      </div>

      <div className="roadmap-detail" role="tabpanel" data-accent={active.accent}>
        <div className="roadmap-goal">
          <div className="roadmap-stage-label"><Flag size={16} /><span>{active.days} / 阶段目标</span><em>{active.codename}</em></div>
          <h3>{active.goal}</h3>
          <p>{active.brief}</p>
          <div className="roadmap-project"><Sparkles size={15} /><span>{active.project}</span></div>
          <div className="roadmap-outcomes">
            <span className="panel-label">通关后你能做到</span>
            <ul>{active.outcomes.map((item) => <li key={item}><Check size={14} />{item}</li>)}</ul>
          </div>
          <div className="roadmap-checkpoint"><Crosshair size={15} /><p>{active.checkpoint}</p></div>
          <div className="roadmap-resources">
            <LinkChips links={active.resources} onJump={onJump} label="延伸资料" />
          </div>
          <button
            type="button"
            className={`project-deliver ${activeProjectDelivered ? 'delivered' : ''} ${activeStageCleared ? 'ready' : ''}`}
            onClick={() => onToggleProject(active.id)}
            aria-pressed={activeProjectDelivered}
          >
            <PackageCheck size={16} />
            <span>
              {activeProjectDelivered
                ? '阶段作品已验收 · 点击可撤销'
                : activeStageCleared
                  ? '任务已全部完成 · 点击验收阶段作品'
                  : `完成全部 ${activeProgress.total} 个任务后才能验收作品（还差 ${activeProgress.total - activeProgress.done} 个）`}
            </span>
          </button>
        </div>

        <div className="roadmap-tasks" onMouseLeave={() => setHoveredTask(null)}>
          <div className="roadmap-tasks-head"><span>本阶段任务清单</span><small>悬停查看做法 · 点击标记完成</small></div>
          {active.tasks.map((task) => {
            const done = doneSet.has(task.id);
            const open = openTaskId === task.id;
            return (
              <div
                key={task.id}
                id={`task-${task.id}`}
                role="button"
                tabIndex={0}
                className={`task-row ${done ? 'completed' : ''} ${open ? 'open' : ''} ${dispatched === task.id ? 'dispatched' : ''}`}
                onClick={() => handleToggle(task.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handleToggle(task.id); }
                }}
                onMouseEnter={() => setHoveredTask(task.id)}
                onFocus={() => setHoveredTask(task.id)}
                onBlur={() => setHoveredTask(null)}
                aria-pressed={done}
                aria-expanded={open}
              >
                {done ? <CheckCircle2 size={21} /> : <Circle size={21} />}
                <span className="task-label">{task.label}</span>
                <small><Clock3 size={13} />约 {task.minutes} 分钟</small>
                <em className="task-xp">+{task.xp} XP</em>
                <i className="task-tier" data-tier={task.tier}>{task.tier}</i>
                {open && (
                  <span className="task-detail">
                    <span className="task-detail-row"><b>怎么做</b>{task.detail}</span>
                    <span className="task-detail-row"><b>交付物</b>{task.deliverable}</span>
                    <span className="task-detail-links">
                      <LinkChips links={taskLinks(task)} onJump={onJump} compact label="相关资料" />
                    </span>
                    <span className="task-detail-meta">
                      <i>能力维度 · {skillAxes.find((axis) => axis.key === task.skill)?.label}</i>
                      <i>{done ? '已完成，点击可撤销' : '点击左侧圆圈标记完成'}</i>
                    </span>
                  </span>
                )}
              </div>
            );
          })}
          <div className="roadmap-next">完成后，再进入下一阶段。跳过的知识，总会在返工时补回来。</div>
        </div>
      </div>

      <div className="roadmap-analytics">
        <div className="analytics-panel radar-panel" data-tilt="4">
          <div className="panel-head"><span className="panel-label">SKILL RADAR / 能力雷达</span><small>按各维度已获 XP 占比计算</small></div>
          <SkillRadar values={skillValues} />
        </div>
        <div className="analytics-panel achievement-panel">
          <div className="panel-head"><span className="panel-label">ACHIEVEMENTS / 成就墙</span><small>{unlocked.size} / {achievements.length} 已解锁</small></div>
          <div className="achievement-grid">
            {achievements.map((item) => {
              const got = unlocked.has(item.id);
              return (
                <div key={item.id} className={`achievement ${got ? 'unlocked' : 'locked'}`} data-tilt="12">
                  <span className="achievement-icon">{got ? <Award size={19} /> : <Lock size={17} />}</span>
                  <span className="achievement-code">{item.code}</span>
                  <strong>{item.name}</strong>
                  <p>{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="roadmap-bottom">
        <p><strong>今天的最小行动：</strong>选一个你本周重复做了 3 次以上的任务，写下它的输入、步骤和验收标准。</p>
        {completedTasks.length > 0 && <button onClick={onReset}><RotateCcw size={14} />重置本地进度</button>}
        <a className="button button-primary button-small" href="#agents">从第一个智能体教程开始<ArrowRight size={16} /></a>
      </div>
    </section>
  );
}
