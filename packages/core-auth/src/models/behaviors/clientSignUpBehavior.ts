// @types
import {Model, ObjectId} from '@mongozest/core';
import to from 'await-to-js';
import createError from 'http-errors';
import log from 'src/utils/logger';
import User from '../user';
import Group from '../group';
import {getDerivedPlaceFromFeature} from '@joonca/utils-maps';

interface SignUpInput {
  mission: Record<string, unknown>;
  organization: Record<string, unknown>;
  user: Record<string, unknown>;
}

// @TODO transaction?

export default function clientSignUpBehavior(model: Model<User>): void {
  const User = model;

  const createUserWithGroup = async (userInput: SignUpInput['user'], roleName: string) => {
    const username = userInput.email;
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

  const createOrganization = async (organizationInput: SignUpInput['organization'], userId: ObjectId) => {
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
      throw createError(409);
    }

    const [organizationErr, insertResult] = await to(
      Organization.insertOne({
        ...organizationInput,
        createdBy: userId,
        updatedBy: userId,
        ownedBy: userId
      })
    );
    if (organizationErr) {
      log.debug(organizationErr);
      throw createError(400);
    }
    const [createdOrganization] = insertResult.ops;
    return createdOrganization;
  };

  const findOrCreatePosition = async (designation: string, userId: ObjectId) => {
    const Position = model.otherModel('Position') as Model<Position>;
    const [findPositionErr, foundPosition] = await to(Position.findOne({designation}, {projection: {_id: 1}}));
    if (findPositionErr) {
      throw createError(400);
    }
    if (foundPosition) {
      return foundPosition;
    }

    const [insertErr, insertResult] = await to(
      Position.insertOne({
        name: '?',
        category: '?',
        isDraft: true,
        designation,
        createdBy: userId,
        updatedBy: userId,
        skills: []
      })
    );
    if (insertErr) {
      log.debug(insertErr);
      throw createError(400);
    }
    const [createdPosition] = insertResult.ops;
    return createdPosition;
  };

  const createMission = async (missionInput: SignUpInput['mission'], userId: ObjectId, organization: ObjectId) => {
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

    const position = await findOrCreatePosition(designation, userId);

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

    const [missionErr, insertResult] = await to(Mission.insertOne(readyToSaveMission));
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
      const user = await createUserWithGroup(userInput, 'client');
      const userId = user._id;
      const {organization: organizationInput} = signUpInput;
      const {_id: organizationId} = await createOrganization(
        {contactEmail: userInput.email, ...organizationInput},
        userId
      );
      const {mission: missionInput} = signUpInput;
      const mission = await createMission(missionInput, userId, organizationId);
      return user;
    }
  });
}
