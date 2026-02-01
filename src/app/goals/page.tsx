"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Goal = {
  id: string;
  title: string;
  target: number;
  progress: number;
};

const LS_GOALS = "moss_v1_goals";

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

export default function GoalsPage() {
  const [loaded, setLoaded] = useState(false);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState<number>(20);

  // load
  useEffect(() => {
    const saved = safeParse<Goal[]>(localStorage.getItem(LS_GOALS), []);
    setGoals(saved);
    setLoaded(true);
  }, []);

  // persist
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(LS_GOALS, JSON.stringify(goals));
  }, [goals, loaded]);

  const canAdd = useMemo(() => goals.length < 3, [goals.length]);

  function addGoal() {
    const t = title.trim();
    if (!t) return;
    if (!canAdd) return;

    const newGoal: Goal = {
      id: uid("goal"),
      title: t,
      target: Math.max(1, Number(target) || 1),
      progress: 0,
    };

    setGoals((prev) => [newGoal, ...prev]);
    setTitle("");
    setTarget(20);
  }

  function removeGoal(id: string) {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  }

  function clampProgress(g: Goal) {
    const pct = Math.min(100, Math.round((g.progress / g.target) * 100));
    return isFinite(pct) ? pct : 0;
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
      <div className="moss-card">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Goals
            </div>
            <div className="mt-1 text-sm moss-muted">
              Keep it simple: max 3 active goals.
            </div>
          </div>

          <Link
            href="/"
            className="text-sm text-slate-600 underline hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            Back to Today
          </Link>
        </div>
      </div>

      {/* Add Goal */}
      <div className="moss-card">
        <div className="text-xs moss-label">New goal</div>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="md:col-span-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Goal title…"
              className="moss-input"
            />
          </div>

          <div className="md:col-span-1">
            <input
              type="number"
              min={1}
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="moss-input"
            />
            <div className="mt-2 text-xs moss-label">
              Target = how many linked tasks to complete.
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="text-xs moss-label">
            {canAdd ? "You can add up to 3 goals." : "Goal limit reached (3)."}
          </div>

          <button
            onClick={addGoal}
            className="moss-button disabled:opacity-50"
            disabled={!canAdd}
          >
            Add Goal
          </button>
        </div>
      </div>

      {/* Goals list */}
      <div className="space-y-3">
        {goals.length === 0 ? (
          <div className="moss-card">
            <div className="text-sm moss-muted">
              No goals yet. Add one above.
            </div>
          </div>
        ) : (
          goals.map((g) => {
            const pct = clampProgress(g);
            const done = g.progress >= g.target;

            return (
              <div key={g.id} className="moss-card">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {g.title}
                    </div>
                    <div className="mt-1 text-xs moss-label">
                      {g.progress}/{g.target} tasks completed • {pct}%
                      {done ? " • ✅ done" : ""}
                    </div>
                  </div>

                  <button
                    onClick={() => removeGoal(g.id)}
                    className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900/60"
                    title="Delete goal"
                    aria-label="Delete goal"
                  >
                    ×
                  </button>
                </div>

                <div className="mt-4 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-2 rounded-full bg-slate-900 dark:bg-slate-100"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-3 text-xs moss-label">
                  Tip: Link tasks on the Today page to update this automatically.
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
