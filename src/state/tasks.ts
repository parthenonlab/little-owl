import { ScheduledTask } from 'node-cron';

/** Every scheduled cron task, stopped on shutdown. */
const tasks: ScheduledTask[] = [];

/**
 * Track a scheduled task so it can be stopped on shutdown.
 *
 * @param task - The cron task to track.
 */
export const addTask = (task: ScheduledTask) => {
  tasks.push(task);
};

/**
 * Return how many tasks are scheduled.
 *
 * @returns The number of tracked tasks.
 */
export const getTaskCount = () => tasks.length;

/** Stop every tracked task and stop tracking them. */
export const stopTasks = () => {
  tasks.forEach(task => task.stop());
  tasks.length = 0;
};
