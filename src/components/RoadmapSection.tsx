import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Award, Check, CheckCircle2, Circle, Clock3, Crosshair, Flag, Lock, RotateCcw, Shuffle, Sparkles, Target, Zap } from 'lucide-react';
import { achievements, rankTiers, skillAxes } from '../data/content';
import { SkillRadar } from './SkillRadar';
import type { RoadmapStage, SkillKey } from '../types';

interface RoadmapSectionProps {
  stages: RoadmapStage[];
  completedTasks: string[];
  onToggleTask: (id: string) => void;
  onReset: () => void;
  onNotify?: (message: string) => void;
}

const emptySkills = (): Record<SkillKey, number> => ({ concept: 0, prompt: 0, workflow: 0, eval: 0, business: 0, stack: 0 });

export function RoadmapSection({ stages, completedTasks, onToggleTask, onReset, onNotify }: RoadmapSectionProps) {
  const [activeId, setActiveId] = useState(stages[0].id);
  const [hoveredTask, setHoveredTask] = useState<string | null>(null);
  const [pinnedTask, setPinnedTask] = useState<string | null>(null);
  const [dispatched, setDispatched] = useState<string | null>(null);

  const active = stages.find((stage) => stage.id === activeId)!;
  const allTasks = useMemo(() => stages.flatMap((stage) => stage.tasks), [stages]);
  const totalTasks = allTasks.length;
  const doneSet = useMemo(() => new Set(completedTasks), [completedTasks]);
  const progress = Math.round((completedTasks.length / totalTasks) * 100);

  const { xp, minutes, skillValues } = useMemo(() => {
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
    return { xp: totalXp, minutes: totalMinutes, skillValues: values };
  }, [allTasks, doneSet]);

  const rankIndex = rankTiers.reduce((best, tier, index) => (xp >= tier.min ? index : best), 0);
  const rank = rankTiers[rankIndex];
  const nextRank = rankTiers[rankIndex + 1];
  const rankProgress = nextRank ? Math.round(((xp - rank.min) / (nextRank.min - rank.min)) * 100) : 100;

  const unlocked = useMemo(() => new Set(achievements.filter((item) => {
    if (item.kind === 'count') return completedTasks.length >= item.threshold;
    if (item.kind === 'all') return completedTasks.length === totalTasks;
    const stage = stages.find((entry) => entry.id === item.stageId);
    return Boolean(stage && stage.tasks.every((task) => doneSet.has(task.id)));
  }).map((item) => item.id)), [completedTasks.length, totalTasks, stages, doneSet]);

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
    if (stageWillClear) onNotify?.(`阶段通关：${stage?.title} · 成就已解锁`);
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

  return (
    <section className="content-section roadmap-section section-shell reveal" id="roadmap">
      <div className="section-heading split-heading">
        <div>
          <div className="eyebrow"><span>06</span>系统学习路径</div>
          <h2 className="glitch-heading" data-text="不从收藏开始，从完成开始。">不从收藏开始，<br />从完成开始。</h2>
        </div>
        <div className="section-heading-aside">
          <p>60 天、四个阶段、20 个可验收任务。每完成一项都会点亮能力雷达、累积 XP 并解锁成就，进度只保存在你的浏览器里。</p>
          <div className="overall-progress"><div><span style={{ width: `${progress}%` }} /></div><strong>{progress}%</strong><small>{completedTasks.length} / {totalTasks} 项</small></div>
        </div>
      </div>

      <div className="roadmap-hud">
        <div className="hud-rank" data-tilt="6">
          <span className="hud-rank-code">{rank.code}</span>
          <strong>{rank.title}</strong>
          <div className="hud-rank-bar"><i style={{ width: `${rankProgress}%` }} /></div>
          <small>{nextRank ? `距 ${nextRank.title} 还差 ${nextRank.min - xp} XP` : '已达最高段位'}</small>
        </div>
        <div className="hud-metrics">
          <div><Zap size={15} /><span>累计 XP</span><strong>{xp}</strong></div>
          <div><Clock3 size={15} /><span>已投入</span><strong>{minutes}<small>min</small></strong></div>
          <div><Award size={15} /><span>成就</span><strong>{unlocked.size}<small>/{achievements.length}</small></strong></div>
          <div><Target size={15} /><span>当前阶段</span><strong>{activeProgress.percent}<small>%</small></strong></div>
        </div>
        <button className="hud-dispatch" onClick={dispatch}><Shuffle size={16} />随机派发一个任务<Crosshair size={15} /></button>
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
            {active.resources.map((resource) => <a key={resource.label} href={resource.href}>{resource.label}<ArrowUpRight size={14} /></a>)}
          </div>
        </div>

        <div className="roadmap-tasks" onMouseLeave={() => setHoveredTask(null)}>
          <div className="roadmap-tasks-head"><span>本阶段任务清单</span><small>悬停查看做法 · 点击标记完成</small></div>
          {active.tasks.map((task) => {
            const done = doneSet.has(task.id);
            const open = openTaskId === task.id;
            return (
              <button
                key={task.id}
                id={`task-${task.id}`}
                className={`${done ? 'completed' : ''} ${open ? 'open' : ''} ${dispatched === task.id ? 'dispatched' : ''}`}
                onClick={() => handleToggle(task.id)}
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
                    <span className="task-detail-meta">
                      <i>能力维度 · {skillAxes.find((axis) => axis.key === task.skill)?.label}</i>
                      <i>{done ? '已完成，点击可撤销' : '点击左侧圆圈标记完成'}</i>
                    </span>
                  </span>
                )}
              </button>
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
        <a className="button button-primary button-small" href="#glossary">从第一个术语开始<ArrowRight size={16} /></a>
      </div>
    </section>
  );
}