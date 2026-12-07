"use client";

import { useCallback, useState } from "react";
import { Checklist, type ChecklistTask } from "@/components/ui/checklist";
import { TASK_LIMIT, TASK_MAX_LENGTH } from "@/lib/tasks";
import { addTask, clearCompletedTasks, setTaskDone } from "./tasks/actions";

type SavedTask = { id: number; text: string; isDone: boolean };
type DashboardTask = ChecklistTask & { id: number | null };

const SAVE_FAILED = "That change wasn't saved. Check your connection and try again.";

export function DashboardTasks({ initialTasks }: { initialTasks: SavedTask[] }) {
  const [tasks, setTasks] = useState<DashboardTask[]>(() =>
    initialTasks.map((task) => ({ key: `task-${task.id}`, id: task.id, text: task.text, done: task.isDone })),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleToggle(key: string) {
    const task = tasks.find((candidate) => candidate.key === key);
    if (!task || task.id === null) return;

    const setDone = (done: boolean) =>
      setTasks((current) => current.map((item) => (item.key === key ? { ...item, done } : item)));
    const done = !task.done;
    setDone(done);
    setErrorMessage(null);

    setTaskDone(task.id, done).then(
      (result) => {
        if (result.ok) return;
        setDone(!done);
        setErrorMessage(result.error);
      },
      () => {
        setDone(!done);
        setErrorMessage(SAVE_FAILED);
      },
    );
  }

  function handleAdd(text: string) {
    const key = crypto.randomUUID();
    const removeDraft = () => setTasks((current) => current.filter((item) => item.key !== key));
    setTasks((current) => [...current, { key, id: null, text, done: false }]);
    setErrorMessage(null);

    addTask(text).then(
      (result) => {
        if (!result.ok) {
          removeDraft();
          setErrorMessage(result.error);
          return;
        }
        setTasks((current) =>
          current.map((item) => (item.key === key ? { ...item, id: result.data.id } : item)),
        );
      },
      () => {
        removeDraft();
        setErrorMessage(SAVE_FAILED);
      },
    );
  }

  const handleFinish = useCallback(() => {
    setTasks((current) => current.filter((item) => !item.done));
    clearCompletedTasks().then(
      (result) => !result.ok && setErrorMessage(result.error),
      () => setErrorMessage(SAVE_FAILED),
    );
  }, []);

  return (
    <section aria-labelledby="my-tasks-heading" className="flex flex-col gap-4">
      <div>
        <h2
          id="my-tasks-heading"
          className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase"
        >
          My tasks
        </h2>
        <p className="mt-1 text-sm text-brand-brown">
          Up to {TASK_LIMIT} things to get done. Tick them off as you go.
        </p>
      </div>
      <div data-stroke="on">
        <Checklist
          tasks={tasks}
          onToggle={handleToggle}
          onAdd={handleAdd}
          onFinish={handleFinish}
          max={TASK_LIMIT}
          maxLength={TASK_MAX_LENGTH}
          corner={24}
        />
      </div>
      {errorMessage && (
        <p role="alert" className="max-w-75 text-sm text-status-error">
          {errorMessage}
        </p>
      )}
    </section>
  );
}
