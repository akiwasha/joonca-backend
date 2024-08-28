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
import {notificationsQueue} from '@joonca/bridge-notifications';
import {pick} from 'lodash';

export const clientSignUpBehavior = (model: Model<User>): void => {
  const userModel = model;
  const clientModel = model.otherModel<Client>('Client');
  const groupModel = model.otherModel<Group>('Group');
  const organizationModel = model.otherModel<Organization>('Organization');
  const positionModel = model.otherModel<Position>('Position');
  const missionModel = model.otherModel<Mission>('Mission');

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

    if (clientInput.hasAcceptedTerms) {
      clientInput.hasAcceptedTermsAt = new Date();
    }
    if (clientInput.hasAcceptedPrivacy) {
      clientInput.hasAcceptedPrivacyAt = new Date();
    }

    const [insertClientErr, insertResult] = await to(clientModel.insertOne(clientInput, {session}));
    if (insertClientErr) {
      log.debug(insertClientErr);
      throw createError(400, insertClientErr);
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

  type MissionInput = Mission & {
    designation: string;
    location: GeocodeFeature;
    hours: [number, number][];
    extraLanguages: string[];
    dates: Date; // @WTF?
  };

  const createMission = async (
    missionInput: Mission,
    userId: ObjectId,
    organizationId: ObjectId,
    session?: ClientSession
  ) => {
    const [insertErr, insertResult] = await to(
      missionModel.insertOne(
        {
          ...missionInput,
          status: 'draft',
          createdBy: userId,
          updatedBy: userId,
          ownedBy: userId,
          organization: organizationId
        },
        {session}
      )
    );
    if (insertErr) {
      log.error(insertErr);
      throw createError(400);
    }
    const [createdMission] = insertResult!.ops;
    return createdMission;
  };

  type SignUpInput = {
    user: User;
    organization: Organization;
    mission: MissionInput;
    hasAcceptedTerms: boolean;
    hasAcceptedPrivacy: boolean;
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
        await notificationsQueue.add(
          'notifyClientAboutVerificationCode',
          {userSid: user._sid, verificationCode: user.verificationCode},
          {lifo: true} // or {priority: 1}
        );
        return userModel.sanitizeUser(user);
      } catch (err) {
        await session.abortTransaction();
        session.endSession();
        throw err;
      }
    },
    signUpClientUserAndOrg: async (signUpInput: SignUpInput) => {
      const {user: userInput, hasAcceptedTerms, hasAcceptedPrivacy} = signUpInput;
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
        await createClient({user: userId, organization: organizationId, hasAcceptedTerms, hasAcceptedPrivacy}, session);
        await session.commitTransaction();
        session.endSession();
        if (!IS_DEV) {
          await notificationsQueue.add(
            'notifyClientAboutVerificationCode',
            {userSid: user._sid, verificationCode: user.verificationCode},
            {lifo: true} // or {priority: 1}
          );
        }
        return userModel.sanitizeUser(user);
      } catch (err) {
        await session.abortTransaction();
        session.endSession();
        throw err;
      }
    },
    requestCodeClient: async (username: string) => {
      log.info(`User with username="${username}" is trying to requestCode`);
      const existingUser = await userModel.findOne({username}, {projection: {verificationAttemptDate: 1}});
      if (!existingUser) {
        throw createError(404);
      }
      const {verificationAttemptDate = new Date(0)} = existingUser;
      const {value: user} = await userModel.findOneAndUpdate(
        {username},
        {$inc: {verificationAttempts: 1}, $set: {verificationAttemptDate: new Date()}},
        {projection: {_id: 1, _sid: 1, verificationCode: 1, verificationAttempts: 1, createdAt: 1}}
      );
      if (!user) {
        throw createError(404);
      }
      if (IS_PROD || IS_DEV) {
        // Rate-limiting throttle
        const elapsedTimeSinceLastVerification = Date.now() - verificationAttemptDate.getTime();
        if (elapsedTimeSinceLastVerification < 2000) {
          throw createError(429);
        }
        // Rate-limiting max attempts
        if (user.verificationAttempts! > 100) {
          throw createError(429);
        }
      }
      await notificationsQueue.add(
        'notifyClientAboutVerificationCode',
        {userSid: user._sid, verificationCode: user.verificationCode},
        {lifo: true} // or {priority: 1}
      );
      log.info(`User with username="${username}" successfully requested a new code`);
      return {ok: 1};
    },
    confirmSignUpClient: async (username: string, verificationCode: string) => {
      log.info(
        `User with username="${username}" is trying to confirm signUp with verificationCode="${verificationCode}"`
      );
      const existingUser = await userModel.findOne({username}, {projection: {verificationAttemptDate: 1}});
      if (!existingUser) {
        throw createError(404);
      }
      const {verificationAttemptDate = new Date(0)} = existingUser;
      const {value: user} = await userModel.findOneAndUpdate(
        {username},
        {$inc: {verificationAttempts: 1}, $set: {verificationAttemptDate: new Date()}},
        {projection: {_id: 1, verificationCode: 1, verificationAttempts: 1, createdAt: 1}}
      );
      if (!user) {
        throw createError(404);
      }
      if (IS_PROD) {
        // Rate-limiting throttle
        const elapsedTimeSinceLastVerification = Date.now() - verificationAttemptDate.getTime();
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
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    },
    forgotPasswordClient: async (username: string) => {
      log.info(`Client with username="${username}" forgot its password and is requesting a verification code"`);
      const existingUser = await userModel.findOne({username}, {projection: {verificationAttemptDate: 1}});
      if (!existingUser) {
        throw createError(404);
      }
      const {verificationAttemptDate = new Date(0)} = existingUser;
      const {value: user} = await userModel.findOneAndUpdate(
        {username},
        {
          $inc: {verificationAttempts: 1},
          $set: {verificationAttemptDate: new Date(), verificationCodeDate: new Date()}
        },
        {projection: {_id: 1, _sid: 1, verificationCode: 1, verificationAttempts: 1, createdAt: 1}}
      );
      if (!user) {
        throw createError(404);
      }
      if (IS_PROD) {
        // Rate-limiting throttle
        const elapsedTimeSinceLastVerification = Date.now() - verificationAttemptDate.getTime();
        if (elapsedTimeSinceLastVerification < 2000) {
          throw createError(429);
        }
        // Rate-limiting max attempts
        if (user.verificationAttempts! > 100) {
          throw createError(429);
        }
      }
      await notificationsQueue.add(
        'notifyClientAboutVerificationCode',
        {userSid: user._sid, verificationCode: user.verificationCode},
        {lifo: true} // or {priority: 1}
      );
      log.info(`Client with username="${username}" successfully requested a new code`);
      return {ok: 1};
    },
    verifyCodeClient: async (username: string, verificationCode: string) => {
      log.info(
        `Client with username="${username}" forgot its password and wants to verify code with verificationCode="${verificationCode}"`
      );
      const existingUser = await userModel.findOne({username}, {projection: {verificationAttemptDate: 1}});
      if (!existingUser) {
        throw createError(404);
      }
      const {verificationAttemptDate = new Date(0)} = existingUser;
      const {value: user} = await userModel.findOneAndUpdate(
        {username},
        {$inc: {verificationAttempts: 1}, $set: {verificationAttemptDate: new Date()}},
        {projection: {_id: 1, verificationCode: 1, verificationCodeDate: 1, verificationAttempts: 1, createdAt: 1}}
      );
      if (!user) {
        throw createError(404);
      }

      if (IS_PROD) {
        // Rate-limiting throttle
        const elapsedTimeSinceLastVerification = Date.now() - verificationAttemptDate.getTime();
        if (elapsedTimeSinceLastVerification < 2000) {
          throw createError(429);
        }
        // Rate-limiting max attempts
        if (user.verificationAttempts! > 100) {
          throw createError(429);
        }

        if (user.verificationCodeDate) {
          const elapsedTimeSinceLastCode = Date.now() - user.verificationCodeDate.getTime();
          // if verification code was sent more than 7 days ago, reject
          if (elapsedTimeSinceLastCode > 1000 * 60 * 60 * 24 * 7) {
            throw createError(429);
          }
        }
      }
      if (user.verificationCode !== verificationCode) {
        log.warn(
          `Client with username="${username}" failed to verify code with verificationCode="${verificationCode}"`
        );
        throw createError(403, 'Invalid verification code');
      }
      log.info(`Client with username="${username}" successfully verified code`);
      const update = await userModel.updateOne({username}, {$set: {verifiedAt: new Date()}});
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    },
    setNewPasswordClient: async (username: string, password: string) => {
      const {value: user} = await userModel.findOneAndUpdate(
        {username},
        {
          $set: {
            password: password
          },
          $unset: {
            passwordExpiresAt: 1
          }
        },
        {projection: {password: 0}}
      );
      if (!user) {
        throw createError(404);
      }
      log.info(
        `Client with username="${user.username}" successfully finished the "Forgot Password?" process and changed his password.`
      );

      return {ok: 1};
    }
  });
};
