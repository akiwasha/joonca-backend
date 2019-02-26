export const testQueueJob = async (queue, jobName, jobData) => {
  return await new Promise((resolve, reject) => {
    if (!Object.keys(queue.handlers).length) {
      queue.defaultProcess('*', 1);
    }
    queue.once('completed', (job, data) => {
      resolve(data);
    });
    queue.once('failed', (job, err) => {
      reject(err);
    });
    queue.add(jobName, jobData);
  });
};
