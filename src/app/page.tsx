"use client";

import React, { useEffect, useMemo, useState } from "react";

type Goal = {
  id: string;
  title: string;
  target: number; // how many linked task completions to finish the goal
  progress: number; // completed linked tasks count
};

type Task = {
  id: string;
  text: string;
  completed: boolean;
  goalId?: string | null;
  createdAt: number;
};

type Staples = {
  work: boolean;
  school: boolean;
  pray: boolean;
};

const LS_TASKS = "moss_v1_tasks";
const LS_GOALS = "moss_v1_goals";
const LS_STAPLES = "moss_v1_staples";
const LS_REFLECTIONS = "moss_v1_reflections";

function safeParse<T>(value: string | null, fallback: T): T {
  try {
    if (!value) return fallback;
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function todayKey() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

const DEFAULT_STAPLES: Staples = { work: false, school: false, pray: false };

const DEFAULT_GOALS: Goal[] = [
  { id: "goal_jobwhispers_100", title: "JobWhispers: reach 100 paid users", target: 20, progress: 0 },
];

export default function Page() {
  const [loaded, setLoaded] = useState(false);

  const [staples, setStaples] = useState<Staples>(DEFAULT_STAPLES);
  const [goals, setGoals] = useState<Goal[]>(DEFAULT_GOALS);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskText, setTaskText] = useState("");
  const [selectedGoalId, setSelectedGoalId] = useState<string>("");

  const [reflection1, setReflection1] = useState("");
  const [reflection2, setReflection2] = useState("");
  const [reflection3, setReflection3] = useState("");
  const [reflection4, setReflection4] = useState("");

  const day = useMemo(() => todayKey(), []);

  // ---- Load localStorage
  useEffect(() => {
    const savedStaples = safeParse<Staples>(localStorage.getItem(LS_STAPLES), DEFAULT_STAPLES);
    const savedGoals = safeParse<Goal[]>(localStorage.getItem(LS_GOALS), DEFAULT_GOALS);
    const savedTasks = safeParse<Task[]>(localStorage.getItem(LS_TASKS), []);
    const savedReflections = safeParse<Record<string, any>>(localStorage.getItem(LS_REFLECTIONS), {});

    setStaples(savedStaples);
    setGoals(savedGoals.length ? savedGoals : DEFAULT_GOALS);
    setTasks(savedTasks);

    const r = savedReflections[day] || {};
    setReflection1(r.q1 || "");
    setReflection2(r.q2 || "");
    setReflection3(r.q3 || "");
    setReflection4(r.q4 || "");

    setLoaded(true);
  }, [day]);

  // ---- Persist
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(LS_STAPLES, JSON.stringify(staples));
  }, [staples, loaded]);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(LS_GOALS, JSON.stringify(goals));
  }, [goals, loaded]);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(LS_TASKS, JSON.stringify(tasks));
  }, [tasks, loaded]);

  useEffect(() => {
    if (!loaded) return;
    const all = safeParse<Record<string, any>>(localStorage.getItem(LS_REFLECTIONS), {});
    all[day] = { q1: reflection1, q2: reflection2, q3: reflection3, q4: reflection4 };
    localStorage.setItem(LS_REFLECTIONS, JSON.stringify(all));
  }, [reflection1, reflection2, reflection3, reflection4, day, loaded]);

  // ---- Derived
  const maxTasks = 5;
  const completedCount = tasks.filter((t) => t.completed).length;
  const remaining = Math.max(0, maxTasks - tasks.length);

  const goalById = useMemo(() => {
    const map = new Map<string, Goal>();
    goals.forEach((g) => map.set(g.id, g));
    return map;
  }, [goals]);

  // ---- Actions
  function addTask() {
    const text = taskText.trim();
    if (!text) return;
    if (tasks.length >= maxTasks) return;

    const newTask: Task = {
      id: uid("task"),
      text,
      completed: false,
      goalId: selectedGoalId || null,
      createdAt: Date.now(),
    };

    setTasks((prev) => [newTask, ...prev]);
    setTaskText("");
    setSelectedGoalId("");
  }

  function deleteTask(id: string) {
    const t = tasks.find((x) => x.id === id);
    setTasks((prev) => prev.filter((x) => x.id !== id));

    // If deleting a completed linked task, roll back goal progress (v1 behavior)
    if (t?.completed && t.goalId) {
      setGoals((prev) =>
        prev.map((g) => (g.id === t.goalId ? { ...g, progress: Math.max(0, g.progress - 1) } : g))
      );
    }
  }

  function toggleTask(id: string) {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;

    const willComplete = !t.completed;

    setTasks((prev) => prev.map((x) => (x.id === id ? { ...x, completed: willComplete } : x)));

    // Update goal progress only if task is linked
    if (t.goalId) {
      setGoals((prev) =>
        prev.map((g) => {
          if (g.id !== t.goalId) return g;
          const delta = willComplete ? 1 : -1;
          return { ...g, progress: Math.max(0, g.progress + delta) };
        })
      );
    }
  }

  if (!loaded) {
    return (
      <div className="moss-card">
        <div className="text-sm moss-muted">Loading…</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="moss-card">
        <div className="text-xs moss-label">Verse / Quote</div>
        <div className="mt-2 text-base text-slate-900 dark:text-slate-100">
          “Indeed, with hardship comes ease.” (Qur’an 94:6)
        </div>
      </div>

      {/* Staples */}
      <div className="moss-card">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Staples (Today)</div>
            <div className="mt-1 text-xs moss-label">Daily life anchors</div>
          </div>
          <div className="text-xs moss-label">Always-on</div>
        </div>

        <div className="mt-4 space-y-3">
          <label className="flex items-center gap-3 text-sm text-slate-900 dark:text-slate-100">
            <input
              type="checkbox"
              checked={staples.work}
              onChange={(e) => setStaples((s) => ({ ...s, work: e.target.checked }))}
              className="h-4 w-4 accent-slate-900 dark:accent-slate-100"
            />
            Work
          </label>

          <label className="flex items-center gap-3 text-sm text-slate-900 dark:text-slate-100">
            <input
              type="checkbox"
              checked={staples.school}
              onChange={(e) => setStaples((s) => ({ ...s, school: e.target.checked }))}
              className="h-4 w-4 accent-slate-900 dark:accent-slate-100"
            />
            School
          </label>

          <label className="flex items-center gap-3 text-sm text-slate-900 dark:text-slate-100">
            <input
              type="checkbox"
              checked={staples.pray}
              onChange={(e) => setStaples((s) => ({ ...s, pray: e.target.checked }))}
              className="h-4 w-4 accent-slate-900 dark:accent-slate-100"
            />
            Pray (5x)
          </label>
        </div>

        <div className="mt-4 text-xs moss-label">
          Staples are daily life anchors. They are not tasks and never block Day Close.
        </div>
      </div>

      {/* Tasks */}
      <div className="moss-card">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Today’s Tasks</div>
            <div className="mt-1 text-xs moss-label">
              Completed: {completedCount}/{tasks.length || 0}
            </div>
          </div>
          <div className="text-xs moss-label">
            Max {maxTasks} • {remaining} left
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <input
            value={taskText}
            onChange={(e) => setTaskText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addTask();
            }}
            placeholder="Add a task…"
            className="moss-input"
          />
          <button onClick={addTask} className="moss-button">
            Add
          </button>
        </div>

        <div className="mt-3">
          <select
            value={selectedGoalId}
            onChange={(e) => setSelectedGoalId(e.target.value)}
            className="moss-input"
          >
            <option value="">No goal</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
          <div className="mt-2 text-xs moss-label">Link this new task to a goal (optional).</div>
        </div>

        <div className="mt-5 space-y-2">
          {tasks.length === 0 ? (
            <div className="text-sm moss-muted">No tasks yet. Add one above.</div>
          ) : (
            tasks.map((t) => {
              const g = t.goalId ? goalById.get(t.goalId) : null;
              return (
                <div
                  key={t.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="flex gap-3">
                    <input
                      type="checkbox"
                      checked={t.completed}
                      onChange={() => toggleTask(t.id)}
                      className="mt-1 h-4 w-4 accent-slate-900 dark:accent-slate-100"
                    />
                    <div>
                      <div
                        className={[
                          "text-sm",
                          t.completed
                            ? "text-slate-400 line-through dark:text-slate-500"
                            : "text-slate-900 dark:text-slate-100",
                        ].join(" ")}
                      >
                        {t.text}
                      </div>
                      {g ? (
                        <div className="mt-1 text-xs moss-label">Goal: {g.title}</div>
                      ) : (
                        <div className="mt-1 text-xs moss-label">No goal</div>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => deleteTask(t.id)}
                    className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900/60"
                    aria-label="Delete task"
                    title="Delete"
                  >
                    ×
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Day Close */}
      <div className="moss-card">
        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Day Close</div>
        <div className="mt-1 text-sm moss-muted">Reflection happens when you’re done for the day.</div>

        <div className="mt-4 space-y-3">
          <div>
            <div className="text-xs moss-label">1) What went well today?</div>
            <input
              value={reflection1}
              onChange={(e) => setReflection1(e.target.value)}
              className="moss-input mt-2"
              placeholder="Write something small…"
            />
          </div>

          <div>
            <div className="text-xs moss-label">2) What felt hard today?</div>
            <input
              value={reflection2}
              onChange={(e) => setReflection2(e.target.value)}
              className="moss-input mt-2"
              placeholder="One honest line…"
            />
          </div>

          <div>
            <div className="text-xs moss-label">3) What distracted me?</div>
            <input
              value={reflection3}
              onChange={(e) => setReflection3(e.target.value)}
              className="moss-input mt-2"
              placeholder="Example: scrolling, overthinking…"
            />
          </div>

          <div>
            <div className="text-xs moss-label">4) What’s the one thing I’ll do tomorrow?</div>
            <input
              value={reflection4}
              onChange={(e) => setReflection4(e.target.value)}
              className="moss-input mt-2"
              placeholder="Set tomorrow up to win…"
            />
          </div>
        </div>

        <div className="mt-4 text-xs moss-label">Saved automatically for {day}.</div>
      </div>
    </div>
  );
}
