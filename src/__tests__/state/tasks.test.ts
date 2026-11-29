import { ScheduledTask } from 'node-cron';

import { addTask, getTaskCount, stopTasks } from '@/state/tasks';

import { fake } from '../fixtures';

const makeTask = () => fake<ScheduledTask>({ stop: jest.fn() });

describe('tasks state', () => {
  beforeEach(() => stopTasks());

  it('tracks added tasks', () => {
    addTask(makeTask());
    addTask(makeTask());

    expect(getTaskCount()).toBe(2);
  });

  it('stops every task and stops tracking them', () => {
    const first = makeTask();
    const second = makeTask();
    addTask(first);
    addTask(second);

    stopTasks();

    expect(first.stop).toHaveBeenCalled();
    expect(second.stop).toHaveBeenCalled();
    expect(getTaskCount()).toBe(0);
  });
});
