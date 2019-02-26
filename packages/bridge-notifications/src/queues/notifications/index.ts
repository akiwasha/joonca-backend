import queue from './queue';
import worker from './worker';

export const defaultWorker = `${__dirname}/worker.ts`;
export {queue, worker};
export default queue;
