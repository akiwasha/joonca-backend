import createError from 'http-errors';
import to from 'await-to-js';
import assert from 'assert';
import {IS_DEV, IS_PROD} from 'src/config/env';
import {notificationsQueue} from '@joonca/bridge-notifications';

// @types
import {Model, ObjectId} from '@mongozest/core';
import log from 'src/utils/logger';

import {isTestMobilePhone} from '../user';
import {create} from 'domain';

const getRandomInt = (length: number): string =>
  String(Math.floor(Math.random() * Math.floor(Math.pow(10, length) - 1))).padStart(length, '0');

interface SignUpInput {
  mission: Record<string, unknown>;
  organization: Record<string, unknown>;
  user: Record<string, unknown>;
}

export default function signUpBehavior(model: Model) {
  const User = model;

  const findOrCreateUser = async (userInput: SignUpInput['user'], roleName: string) => {
    const username = userInput.email;
    const [findUserErr, foundUser] = await to(User.findOne({username}));
    if (findUserErr) {
      throw createError(400);
    }
    if (foundUser) {
      return foundUser;
    }

    const Group = model.otherModel('Group');
    const [findGroupErr, group] = await to(Group.findOne({name: `${roleName}s`}, {projection: {_id: 1}}));
    if (findGroupErr || !group) {
      throw createError(400);
    }
    const {_id: groupId} = group;
    const [userErr, insertResult] = await to(
      User.insertOne({
        ...userInput,
        username,
        role: roleName,
        groups: [groupId],
        isVerified: false
      })
    );
    if (userErr) {
      log.debug(userErr);
      throw createError(400);
    }
    const [createdUser] = insertResult.ops;
    return createdUser;
  };

  const findOrCreateOrganization = async (organizationInput: SignUpInput['organization'], userId: ObjectId) => {
    const Organization = model.otherModel('Organization');
    if (!organizationInput?.legal?.number) {
      throw createError(400);
    }
    const {number: legalNumber} = organizationInput.legal.number;
    const [findOrganizationErr, foundOrganization] = await to(Organization.findOne({'legal.number': legalNumber}));
    if (findOrganizationErr) {
      throw createError(400);
    }
    if (foundOrganization) {
      return foundOrganization;
    }

    const [organizationErr, insertResult] = await to(
      Organization.insertOne({
        ...organizationInput,
        owner: userId
      })
    );
    if (organizationErr) {
      log.debug(organizationErr);
      throw createError(400);
    }
    const [createdOrganization] = insertResult.ops;
    return createdOrganization;
  };

  // @TODO postInitialize
  model.addStatics({
    signUp: async (signUpInput: SignUpInput, roleName: string) => {
      const {user: userInput} = signUpInput;
      const user = await findOrCreateUser(userInput, roleName);
      const {organization: organizationInput} = signUpInput;
      const organization = await findOrCreateOrganization(organizationInput, user._id);
      d({user, organization});
    }
  });
}
