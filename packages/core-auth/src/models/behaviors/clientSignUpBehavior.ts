// @types
import {Model, ObjectId} from '@mongozest/core';
import to from 'await-to-js';
import createError from 'http-errors';
import log from 'src/utils/logger';
import User from '../user';
import Group from '../group';
import {getDerivedPlaceFromFeature} from '@joonca/utils-maps';
import {IS_PROD, IS_DEV} from 'src/config/env';
import getRandomInt from 'src/utils/getRandomInt';
import assert from 'assert';
import {ClientSession} from 'mongodb';

interface SignUpInput {
  mission: Record<string, unknown>;
  organization: Record<string, unknown>;
  user: Record<string, unknown>;
}

// @TODO transaction?

export default function clientSignUpBehavior(model: Model<User>): void {
  const User = model;

  const createUserWithGroup = async (userInput: SignUpInput['user'], roleName: string, session?: ClientSession) => {
    const username = userInput.email;
    assert(username, 'Missing `username`');
    const [findUserErr, foundUser] = await to(User.findOne({username}));
    if (findUserErr) {
      throw createError(400);
    }
    if (foundUser) {
      throw createError(409);
    }

    const Group = model.otherModel('Group') as Model<Group>;
    const [findGroupErr, group] = await to(Group.findOne({name: `${roleName}s`}, {projection: {_id: 1}}));
    if (findGroupErr || !group) {
      throw createError(400);
    }
    const {_id: groupId} = group;

    const verificationCode = IS_DEV ? 8888 : getRandomInt(4);
    const verificationPayload = {isVerified: false, verificationCode, verificationCodeDate: new Date()};
    const [userErr, insertResult] = await to(
      User.insertOne(
        {
          ...userInput,
          ...verificationPayload,
          username,
          role: roleName,
          groups: [groupId]
        },
        {session}
      )
    );
    if (userErr) {
      log.debug(userErr);
      throw createError(400);
    }
    const [createdUser] = insertResult.ops;
    return createdUser;
  };

  type CreateClientInput = {
    user: ObjectId;
    organization: ObjectId;
  };
  const createClient = async (clientInput: CreateClientInput, session?: ClientSession) => {
    const Client = model.otherModel('Client');
    const {user, organization} = clientInput;
    const [findClientErr, foundClient] = await to(Client.findOne({user, organization}));
    if (findClientErr) {
      throw createError(400, findClientErr);
    }
    if (foundClient) {
      throw createError(409, 'Existing client');
    }

    const [clientErr, insertResult] = await to(
      Client.insertOne(
        {
          user,
          organization
        },
        {session}
      )
    );
    if (clientErr) {
      log.debug(clientErr);
      throw createError(400);
    }
    const [createdClient] = insertResult.ops;
    return createdClient;
  };

  const createOrganization = async (
    organizationInput: SignUpInput['organization'],
    userId: ObjectId,
    session?: ClientSession
  ) => {
    const Organization = model.otherModel('Organization');
    if (!organizationInput?.legal?.number) {
      throw createError(400);
    }
    const {number: legalNumber} = organizationInput.legal;
    const [findOrganizationErr, foundOrganization] = await to(Organization.findOne({'legal.number': legalNumber}));
    if (findOrganizationErr) {
      throw createError(400);
    }
    if (foundOrganization) {
      if (foundOrganization.ownedBy) {
        throw createError(409, 'Existing organization with same legalNumber');
      } else {
        const [updateOrganizationErr, updateResult] = await to(
          Organization.updateById(
            foundOrganization._id,
            {
              $set: {
                ...organizationInput,
                ownedBy: userId
              }
            },
            {session}
          )
        );
        return foundOrganization;
      }
    }

    const [organizationErr, insertResult] = await to(
      Organization.insertOne(
        {
          ...organizationInput,
          createdBy: userId,
          updatedBy: userId,
          ownedBy: userId
        },
        {session}
      )
    );
    if (organizationErr) {
      log.debug(organizationErr);
      throw createError(400);
    }
    const [createdOrganization] = insertResult.ops;
    return createdOrganization;
  };

  const findOrCreatePosition = async (designation: string, userId: ObjectId, session?: ClientSession) => {
    const Position = model.otherModel('Position') as Model<Position>;
    const [findPositionErr, foundPosition] = await to(Position.findOne({designation}, {projection: {_id: 1}}));
    if (findPositionErr) {
      throw createError(400);
    }
    if (foundPosition) {
      return foundPosition;
    }

    const [insertErr, insertResult] = await to(
      Position.insertOne(
        {
          name: '?',
          category: '?',
          isDraft: true,
          designation,
          createdBy: userId,
          updatedBy: userId,
          skills: []
        },
        {session}
      )
    );
    if (insertErr) {
      log.debug(insertErr);
      throw createError(400);
    }
    const [createdPosition] = insertResult.ops;
    return createdPosition;
  };

  const createMission = async (
    missionInput: SignUpInput['mission'],
    userId: ObjectId,
    organization: ObjectId,
    session?: ClientSession
  ) => {
    const Mission = model.otherModel('Mission');

    const {
      designation,
      location,
      datesType,
      dates,
      hoursType,
      hours,
      languageLevels,
      extraLanguages,
      ...otherMissionInput
    } = missionInput;

    const position = await findOrCreatePosition(designation, userId, session);

    const place = getDerivedPlaceFromFeature(location);
    let dateSlots;
    if (datesType === 'single') {
      dateSlots = hours.map((hoursSlot) => ({
        startDate: dates,
        endDate: dates,
        startTime: new Date(hoursSlot[0]),
        endTime: new Date(hoursSlot[1]),
        ofVariableDuration: false,
        estimatedDriftHours: 0
      }));
    }

    const allLanguageLevels = {
      ...extraLanguages.reduce((soFar, language) => ({...soFar, [language]: 'B1'}), {}),
      ...languageLevels
    };

    const readyToSaveMission = {
      ...otherMissionInput,
      dateSlots,
      place,
      languageLevels: allLanguageLevels,
      status: 'draft',
      position: position._id,
      organization,
      createdBy: userId,
      updatedBy: userId,
      ownedBy: userId
    };

    const [missionErr, insertResult] = await to(Mission.insertOne(readyToSaveMission, {session}));
    if (missionErr) {
      console.dir({missionErr});
      log.error(missionErr);
      throw createError(400);
    }
    const [createdMission] = insertResult.ops;
    return createdMission;
  };

  // @TODO postInitialize
  model.addStatics({
    signUpClient: async (signUpInput: SignUpInput) => {
      const {user: userInput} = signUpInput;
      const session = model.startSession();
      session.startTransaction();
      try {
        const user = await createUserWithGroup(userInput, 'client', session);
        const userId = user._id;
        const {organization: organizationInput} = signUpInput;
        const {_id: organizationId} = await createOrganization(
          {contactEmail: userInput.email, invoiceEmail: userInput.email, ...organizationInput},
          userId,
          session
        );
        const client = await createClient({user: userId, organization: organizationId}, session);
        const {mission: missionInput} = signUpInput;
        const mission = await createMission(missionInput, userId, organizationId, session);
        await session.commitTransaction();
        session.endSession();
        return user;
      } catch (err) {
        await session.abortTransaction();
        session.endSession();
        throw err;
      }
    },
    confirmSignUpClient: async (username: string, verificationCode: string) => {
      const User = model;
      // assert(Object.keys(filter).length > 0);
      log.info(
        `Client with username="${username}" is trying to confirm signUp with verificationCode="${verificationCode}"`
      );
      const {value: user} = await User.findOneAndUpdate(
        {username},
        {$inc: {verificationAttempts: 1}, $set: {verificationAttemptDate: new Date()}},
        {projection: {_id: 1, verificationCode: 1, verificationAttempts: 1, verificationAttemptDate: 1, createdAt: 1}}
      );
      if (!user) {
        throw createError(404);
      }
      if (IS_PROD) {
        // Rate-limiting throttle
        const elapsedTimeSinceLastVerification = Date.now() - user.verificationAttemptDate * 1;
        if (elapsedTimeSinceLastVerification < 2000) {
          throw createError(429);
        }
        // Rate-limiting max attempts
        if (user.verificationAttempts > 100) {
          throw createError(429);
        }
      }
      if (user.verificationCode !== verificationCode) {
        log.warn(
          `User with username="${username}" failed to confirm signUp with verificationCode="${verificationCode}"`
        );
        throw createError(403, 'Invalid verification code');
      }
      log.info(`User with username="${username}" successfully confirmed signUp`);
      const update = await User.updateOne({username}, {$set: {isVerified: true, verifiedAt: new Date()}});
      // const {result, matchedCount, modifiedCount} = update;
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    }
  });
}
