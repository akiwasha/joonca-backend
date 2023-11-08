import {ObjectId} from '@joonca/typings';

export const getClientWorkerStatsFacet = () => {
  return {
    workerStats: [
      {
        $project: {
          worker: {$first: '$workers'}
        }
      },
      {
        $project: {
          _sid: '$worker._sid',
          worker: '$worker._id'
        }
      },
      {
        $unset: ['_id']
      }
    ],
    applicationStats: [
      {
        $project: {
          worker: '$_id',
          applicationCount: 1,
          confirmedApplicationCount: 1,
          firstApplicationDate: 1,
          lastApplicationDate: 1
        }
      },
      {
        $unset: ['_id']
      }
    ],
    enrollmentStats: [
      {
        $lookup: {
          from: 'enrollments',
          localField: '_id',
          foreignField: 'worker',
          as: 'enrollments'
        }
      },
      {$unwind: '$enrollments'},
      {$sort: {'enrollments.createdAt': -1}},
      {
        $group: {
          _id: {worker: '$_id'},
          worker: {$first: '$_id'},
          enrollmentCount: {$sum: 1},
          // enrollments: {
          //   $addToSet: '$enrollments._sid'
          // },
          desertedEnrollmentCount: {
            $sum: {
              $cond: {
                if: {$eq: ['$enrollments.status', 'deserted']},
                then: 1,
                else: 0
              }
            }
          },
          lastDesertedEnrollmentDate: {
            $max: {
              $cond: {
                if: {$eq: ['$enrollments.status', 'deserted']},
                then: '$enrollments.statusDate',
                else: null
              }
            }
          },
          firstEnrollmentDate: {$min: '$enrollments.createdAt'},
          lastEnrollmentDate: {$max: '$enrollments.createdAt'}
        }
      },
      {
        $unset: ['_id']
      }
    ],
    timesheetStats: [
      {
        $lookup: {
          from: 'timesheets',
          localField: '_id',
          foreignField: 'worker',
          as: 'timesheets'
        }
      },
      {$unwind: '$timesheets'},
      {$sort: {'timesheets.createdAt': -1}},
      {
        $group: {
          _id: {worker: '$_id'},
          worker: {$first: '$_id'},
          timesheetCount: {$sum: 1},
          totalTimesheetMinuteCount: {$sum: '$timesheets.minuteCount'},
          firstTimesheetDate: {$min: '$timesheets.createdAt'},
          lastTimesheetDate: {$max: '$timesheets.createdAt'}
        }
      },
      {
        $unset: ['_id']
      }
    ],
    invoiceStats: [
      {
        $lookup: {
          from: 'invoices',
          localField: '_id',
          foreignField: 'worker',
          as: 'invoices'
        }
      },
      {$unwind: '$invoices'},
      {$sort: {createdAt: -1}},
      {
        $group: {
          _id: {worker: '$_id'},
          worker: {$first: '$_id'},
          invoiceCount: {$sum: 1},
          totalInvoiceAmountExcludingTaxes: {$sum: '$invoices.amountExcludingTaxes'},
          firstInvoiceDate: {$min: '$invoices.createdAt'},
          lastInvoiceDate: {$max: '$invoices.createdAt'}
        }
      },
      {
        $addFields: {
          totalInvoiceAmountExcludingTaxes: {$toDouble: '$totalInvoiceAmountExcludingTaxes'}
        }
      },
      {
        $unset: ['_id']
      }
    ]
  };
};

export const getAdminWorkerStatsFacet = () => {
  return {
    devicesStats: [
      {
        $lookup: {
          from: 'devices',
          localField: 'user',
          foreignField: 'ownedBy',
          as: 'devices'
        }
      },
      {$unwind: '$devices'},
      {$sort: {createdAt: -1}},
      {
        $group: {
          _id: {user: '$user'},
          worker: {$first: '$_id'},
          lastSeenAt: {$max: '$devices.lastSeenAt'}
        }
      },
      {
        $unset: ['_id']
      }
    ]
  };
};

export const getClientWorkerStatsFacetForOrganization = (organizationId: ObjectId) => {
  return {
    workerStats: [
      {
        $project: {
          worker: {$first: '$workers'}
        }
      },
      {
        $project: {
          _sid: '$worker._sid',
          worker: '$worker._id',
          isBlacklisted: {
            $in: [
              organizationId,
              {
                $cond: {
                  if: {$eq: [{$type: '$worker.blacklistedOrganizations'}, 'array']},
                  then: '$worker.blacklistedOrganizations',
                  else: []
                }
              }
            ]
          },
          isWhitelisted: {
            $in: [
              organizationId,
              {
                $cond: {
                  if: {$eq: [{$type: '$worker.whitelistedOrganizations'}, 'array']},
                  then: '$worker.whitelistedOrganizations',
                  else: []
                }
              }
            ]
          }
        }
      },
      {
        $unset: ['_id']
      }
    ],
    applicationStats: [
      {
        $project: {
          worker: '$_id',
          applicationCount: 1,
          confirmedApplicationCount: 1,
          firstApplicationDate: 1,
          lastApplicationDate: 1
        }
      },
      {
        $unset: ['_id']
      }
    ],
    enrollmentStats: [
      {
        $lookup: {
          from: 'enrollments',
          localField: '_id',
          foreignField: 'worker',
          as: 'enrollments'
        }
      },
      {$unwind: '$enrollments'},
      {
        $match: {'enrollments.organization': organizationId}
      },
      {$sort: {'enrollments.createdAt': -1}},
      {
        $group: {
          _id: {worker: '$_id'},
          worker: {$first: '$_id'},
          enrollmentCount: {$sum: 1},
          // enrollments: {
          //   $addToSet: '$enrollments._sid'
          // },
          desertedEnrollmentCount: {
            $sum: {
              $cond: {
                if: {$eq: ['$enrollments.status', 'deserted']},
                then: 1,
                else: 0
              }
            }
          },
          lastDesertedEnrollmentDate: {
            $max: {
              $cond: {
                if: {$eq: ['$enrollments.status', 'deserted']},
                then: '$enrollments.statusDate',
                else: null
              }
            }
          },
          firstEnrollmentDate: {$min: '$enrollments.createdAt'},
          lastEnrollmentDate: {$max: '$enrollments.createdAt'}
        }
      },
      {
        $unset: ['_id']
      }
    ],
    timesheetStats: [
      {
        $lookup: {
          from: 'timesheets',
          localField: '_id',
          foreignField: 'worker',
          as: 'timesheets'
        }
      },
      {$unwind: '$timesheets'},
      {
        $match: {'timesheets.organization': organizationId}
      },
      {$sort: {'timesheets.createdAt': -1}},
      {
        $group: {
          _id: {worker: '$_id'},
          worker: {$first: '$_id'},
          timesheetCount: {$sum: 1},
          totalTimesheetMinuteCount: {$sum: '$timesheets.minuteCount'},
          firstTimesheetDate: {$min: '$timesheets.createdAt'},
          lastTimesheetDate: {$max: '$timesheets.createdAt'}
        }
      },
      {
        $unset: ['_id']
      }
    ],
    invoiceStats: [
      {
        $lookup: {
          from: 'invoices',
          localField: '_id',
          foreignField: 'worker',
          as: 'invoices'
        }
      },
      {$unwind: '$invoices'},
      {
        $match: {organization: organizationId}
      },
      {$sort: {createdAt: -1}},
      {
        $group: {
          _id: {worker: '$_id'},
          worker: {$first: '$_id'},
          invoiceCount: {$sum: 1},
          totalInvoiceAmountExcludingTaxes: {$sum: '$invoices.amountExcludingTaxes'},
          firstInvoiceDate: {$min: '$invoices.createdAt'},
          lastInvoiceDate: {$max: '$invoices.createdAt'}
        }
      },
      {
        $addFields: {
          totalInvoiceAmountExcludingTaxes: {$toDouble: '$totalInvoiceAmountExcludingTaxes'}
        }
      },
      {
        $unset: ['_id']
      }
    ]
  };
};
