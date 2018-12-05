import createError from 'http-errors';
import {ObjectId} from 'mongodb';
import assert from 'assert';

export default function workerProfileBehavior(model: Model) {
  const Worker = model;
  model.addStatics({
    createProfile: async (workerInput: object, userId: ObjectId) => {
      const User = model.otherModel('User');
      assert(userId, 'Missing required `userId`');
      const user = await User.findOne({_id: userId}, {projection: {_id: 1}});
      if (!user) {
        throw createError(403);
      }
      const existingWorker = await Worker.findOne({user: userId}, {projection: {_id: 1}});
      // @TODO properly support upsert!
      // const update = await Worker.updateOne({user: userId}, {$set: {...workerInput, user: userId}}, {upsert: true});
      const operation = existingWorker
        ? await Worker.findAndUpdateOne({user: userId}, {$set: {...workerInput, user: userId}}, {returnOriginal: false})
        : await Worker.insertOne({...workerInput, user: userId});
      const result = existingWorker ? operation.value : operation.ops[0];
      return result;
    }
  });
}

/*
{ result:
     { n: 1,
       nModified: 0,
       upserted: [ { index: 0, _id: 5bc70ef5f317f987c9550463 } ],
       opTime:
        { ts: Timestamp { _bsontype: 'Timestamp', low_: 15, high_: 1539772149 },
          t: 2 },
       electionId: 7fffffff0000000000000002,
       ok: 1,
       operationTime: Timestamp { _bsontype: 'Timestamp', low_: 15, high_: 1539772149 },
       '$clusterTime':
        { clusterTime: Timestamp { _bsontype: 'Timestamp', low_: 15, high_: 1539772149 },
          signature:
           { hash:
              Binary {
                _bsontype: 'Binary',
                sub_type: 0,
                position: 20,
                buffer: <Buffer 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00> },
             keyId: 0 } } },
    modifiedCount: 0,
    upsertedId: { index: 0, _id: 5bc70ef5f317f987c9550463 },
    upsertedCount: 1,
    matchedCount: 0 }

 { result:
     { n: 1,
       nModified: 1,
       opTime:
        { ts: Timestamp { _bsontype: 'Timestamp', low_: 16, high_: 1539772149 },
          t: 2 },
       electionId: 7fffffff0000000000000002,
       ok: 1,
       operationTime: Timestamp { _bsontype: 'Timestamp', low_: 16, high_: 1539772149 },
       '$clusterTime':
        { clusterTime: Timestamp { _bsontype: 'Timestamp', low_: 16, high_: 1539772149 },
          signature:
           { hash:
              Binary {
                _bsontype: 'Binary',
                sub_type: 0,
                position: 20,
                buffer: <Buffer 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00> },
             keyId: 0 } } },
    modifiedCount: 1,
    upsertedId: null,
    upsertedCount: 0,
    matchedCount: 1 } ]
*/
