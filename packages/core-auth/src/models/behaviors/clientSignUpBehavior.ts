import type {
  Client,
  GeocodeFeature,
  Group,
  Mission,
  MissionDateSlot,
  MissionStatus,
  Organization,
  Position,
  User,
  UserRole
} from '@joonca/typings';
import {getDerivedPlaceFromFeature} from '@joonca/utils-maps';
import {Model, ObjectId} from '@mongozest/core';
import assert from 'assert';
import to from 'await-to-js';
import createError from 'http-errors';
import {ClientSession} from 'mongodb';
import {IS_DEV, IS_PROD} from 'src/config/env';
import getRandomInt from 'src/utils/getRandomInt';
import log from 'src/utils/logger';

export const clientSignUpBehavior = (model: Model<Client>): void => {
  const clientModel = model;
  const userModel = clientModel.otherModel<User>('User');
  const groupModel = clientModel.otherModel<Group>('Group');
  const organizationModel = clientModel.otherModel<Organization>('Organization');
  const positionModel = clientModel.otherModel<Position>('Position');
  const missionModel = clientModel.otherModel<Mission>('Mission');

  const createUserWithGroup = async (userInput: User, roleName: UserRole, session?: ClientSession) => {
    const username = userInput.email as string;
    assert(username, 'Missing `username`');
    const [findUserErr, foundUser] = await to(clientModel.findOne({username}));
    if (findUserErr) {
      throw createError(400);
    }
    if (foundUser) {
      throw createError(409);
    }

    const [findGroupErr, group] = await to(groupModel.findOne({name: `${roleName}s`}, {projection: {_id: 1}}));
    if (findGroupErr || !group) {
      throw createError(400);
    }
    const {_id: groupId} = group;

    const verificationCode = `${IS_DEV ? 8888 : getRandomInt(4)}`;
    const verificationPayload = {isVerified: false, verificationCode, verificationCodeDate: new Date()};
    const [userErr, insertResult] = await to(
      userModel.insertOne(
        {
          ...userInput,
          ...verificationPayload,
          username,
          role: roleName,
          groups: [groupId!]
        },
        {session}
      )
    );
    if (userErr) {
      log.debug(userErr);
      throw createError(400);
    }
    const [createdUser] = insertResult!.ops;
    return createdUser;
  };

  const createClient = async (clientInput: Client, session?: ClientSession) => {
    const {user, organization} = clientInput;
    const [findClientErr, foundClient] = await to(clientModel.findOne({user, organization}));
    if (findClientErr) {
      throw createError(400, findClientErr);
    }
    if (foundClient) {
      throw createError(409, 'Existing client');
    }

    const [clientErr, insertResult] = await to(
      clientModel.insertOne(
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
    const [createdClient] = insertResult!.ops;
    return createdClient;
  };

  const createOrganization = async (organizationInput: Organization, userId: ObjectId, session?: ClientSession) => {
    if (!organizationInput?.legal?.number) {
      throw createError(400);
    }
    const {number: legalNumber} = organizationInput.legal;
    const [findOrganizationErr, foundOrganization] = await to(organizationModel.findOne({'legal.number': legalNumber}));
    if (findOrganizationErr) {
      throw createError(400);
    }
    if (foundOrganization) {
      if (foundOrganization.ownedBy) {
        throw createError(409, 'Existing organization with same legalNumber');
      } else {
        await to(
          organizationModel.updateById(
            foundOrganization._id!,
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
      organizationModel.insertOne(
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
    const [createdOrganization] = insertResult!.ops;
    return createdOrganization;
  };

  const findOrCreatePosition = async (designation: string, userId: ObjectId, session?: ClientSession) => {
    const [findPositionErr, foundPosition] = await to(positionModel.findOne({designation}, {projection: {_id: 1}}));
    if (findPositionErr) {
      throw createError(400);
    }
    if (foundPosition) {
      return foundPosition;
    }

    const [insertErr, insertResult] = await to(
      positionModel.insertOne(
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
    const [createdPosition] = insertResult!.ops;
    return createdPosition;
  };

  type MissionInput = Mission & {
    designation: string;
    location: GeocodeFeature;
    hours: [number, number][];
    extraLanguages: string[];
    dates: Date; // @WTF?
  };

  const createMission = async (
    missionInput: MissionInput,
    userId: ObjectId,
    organizationId: ObjectId,
    session?: ClientSession
  ) => {
    const {
      designation,
      location,
      datesType,
      dates,
      // hoursType,
      hours,
      languageLevels,
      extraLanguages,
      ...otherMissionInput
    } = missionInput;

    const position = await findOrCreatePosition(designation, userId, session);

    const place = getDerivedPlaceFromFeature(location);

    if (datesType !== 'single') {
      throw new Error('@TODO');
    }

    const dateSlots: MissionDateSlot[] = hours.map((hoursSlot) => ({
      startDate: dates,
      endDate: dates,
      startTime: new Date(hoursSlot[0]),
      endTime: new Date(hoursSlot[1]),
      ofVariableDuration: false,
      estimatedDriftHours: 0
    }));

    const allLanguageLevels = {
      ...extraLanguages.reduce((soFar, language) => ({...soFar, [language]: 'B1'}), {}),
      ...languageLevels
    };

    const readyToSaveMission = {
      ...otherMissionInput,
      dateSlots,
      place,
      languageLevels: allLanguageLevels,
      status: 'draft' as MissionStatus,
      position: position._id!,
      organization: organizationId,
      createdBy: userId,
      updatedBy: userId,
      ownedBy: userId
    };

    const [missionErr, insertResult] = await to(missionModel.insertOne(readyToSaveMission, {session}));
    if (missionErr) {
      log.error(missionErr);
      throw createError(400);
    }
    const [createdMission] = insertResult!.ops;
    return createdMission;
  };

  type SignUpInput = {
    user: User;
    organization: Organization;
    mission: MissionInput;
  };

  // @TODO postInitialize
  model.addStatics({
    signUpClient: async (signUpInput: SignUpInput) => {
      const {user: userInput} = signUpInput;
      const session = model.startSession();
      session.startTransaction();
      try {
        const user = await createUserWithGroup(userInput, 'client' as UserRole, session);
        const userId = user._id;
        const {organization: organizationInput} = signUpInput;
        const {_id: organizationId} = await createOrganization(
          Object.assign({contactEmail: userInput.email, invoiceEmail: userInput.email}, organizationInput),
          userId,
          session
        );
        const client = await createClient({user: userId, organization: organizationId}, session);
        const {mission: missionInput} = signUpInput;
        const mission = await createMission(missionInput, userId, organizationId!, session);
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
      log.info(
        `Client with username="${username}" is trying to confirm signUp with verificationCode="${verificationCode}"`
      );
      const {value: user} = await userModel.findOneAndUpdate(
        {username},
        {$inc: {verificationAttempts: 1}, $set: {verificationAttemptDate: new Date()}},
        {projection: {_id: 1, verificationCode: 1, verificationAttempts: 1, verificationAttemptDate: 1, createdAt: 1}}
      );
      if (!user) {
        throw createError(404);
      }
      if (IS_PROD) {
        // Rate-limiting throttle
        const elapsedTimeSinceLastVerification = Date.now() - user.verificationAttemptDate!.getTime();
        if (elapsedTimeSinceLastVerification < 2000) {
          throw createError(429);
        }
        // Rate-limiting max attempts
        if (user.verificationAttempts! > 100) {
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
      const update = await userModel.updateOne({username}, {$set: {isVerified: true, verifiedAt: new Date()}});
      // const {result, matchedCount, modifiedCount} = update;
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    }
  });
};
