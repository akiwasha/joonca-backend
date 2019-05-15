export const application = {
  mission: null,
  position: null,
  organization: null,
  worker: null,
  statusHistory: [
    {
      status: 'applying',
      role: 'worker',
      date: '2019-01-04T15:28:28.930Z'
    }
  ],
  workerStatus: 'applying',
  workerStatusDate: '2019-01-04T15:28:28.930Z',
  clientStatus: 'pending',
  clientStatusDate: '2019-01-04T15:28:28.930Z',
  latestStatus: 'applying',
  latestStatusDate: '2019-01-04T15:28:28.930Z'
};

export const application_withdrawn = {
  mission: null,
  position: null,
  organization: null,
  worker: null,
  statusHistory: [
    {
      status: 'applying',
      role: 'worker',
      date: '2019-01-04T15:28:28.930Z'
    },
    {
      status: 'withdrawn',
      role: 'worker',
      date: '2019-01-05T15:28:28.930Z'
    }
  ],
  workerStatus: 'withdrawn',
  workerStatusDate: '2019-01-05T15:30:28.930Z',
  clientStatus: 'pending',
  clientStatusDate: '2019-01-04T15:28:28.930Z',
  latestStatus: 'withdrawn',
  latestStatusDate: '2019-01-05T15:30:28.930Z'
};

export const application_accepted = {
  mission: null,
  position: null,
  organization: null,
  worker: null,
  statusHistory: [
    {
      status: 'applying',
      role: 'worker',
      date: '2019-01-04T15:28:28.930Z'
    },
    {
      status: 'accepted',
      role: 'client',
      date: '2019-01-05T15:28:28.930Z'
    }
  ],
  workerStatus: 'applying',
  workerStatusDate: '2019-01-04T15:28:28.930Z',
  clientStatus: 'accepted',
  clientStatusDate: '2019-01-05T15:30:28.930Z',
  latestStatus: 'accepted',
  latestStatusDate: '2019-01-05T15:30:28.930Z'
};

export const application_rejected = {
  mission: null,
  position: null,
  organization: null,
  worker: null,
  statusHistory: [
    {
      status: 'applying',
      role: 'worker',
      date: '2019-01-04T15:28:28.930Z'
    },
    {
      status: 'rejected',
      role: 'client',
      date: '2019-01-05T15:28:28.930Z'
    }
  ],
  workerStatus: 'applying',
  workerStatusDate: '2019-01-04T15:28:28.930Z',
  clientStatus: 'rejected',
  clientStatusDate: '2019-01-05T15:30:28.930Z',
  latestStatus: 'rejected',
  latestStatusDate: '2019-01-05T15:30:28.930Z'
};

export const application_confirmed = {
  mission: null,
  position: null,
  organization: null,
  worker: null,
  statusHistory: [
    {
      status: 'applying',
      role: 'worker',
      date: '2019-01-04T15:28:28.930Z'
    },
    {
      status: 'accepted',
      role: 'client',
      date: '2019-01-05T15:28:28.930Z'
    },
    {
      status: 'scheduled',
      role: 'client',
      date: '2019-01-05T15:30:28.930Z'
    },
    {
      status: 'confirmed',
      role: 'worker',
      date: '2019-01-05T15:32:28.930Z'
    }
  ],
  workerStatus: 'confirmed',
  workerStatusDate: '2019-01-05T15:32:28.930Z',
  clientStatus: 'scheduled',
  clientStatusDate: '2019-01-05T15:30:28.930Z',
  latestStatus: 'confirmed',
  latestStatusDate: '2019-01-05T15:32:28.930Z'
};
