import {memoize, filter, find, groupBy, sortBy} from 'lodash';
import {promisify} from 'util';
import fs from 'fs';
import csv from 'csvtojson';
import log from '@joonca/utils-logger';

const writeFileAsync = promisify(fs.writeFile);
const existsAsync = promisify(fs.exists);

export const parseDesignations = async () => {
  d('damn', __dirname);
  const [designations] = await Promise.all([
    csv().fromFile(`${__dirname}/assets/unix_referentiel_appellation_v337_utf8.csv`)
  ]);

  const designationProfessions = designations.reduce((soFar, designation) => {
    soFar[designation.code_ogr] = designation.code_rome;
    return soFar;
  }, {});
  await writeFileAsync(
    `${__dirname}/../build/designation_professions.json`,
    JSON.stringify(designationProfessions, null, 2)
  );

  d({designation: designations[0]});
};

export const parseActivities = async () => {
  d('damn', __dirname);
  const [links, activities, skills] = await Promise.all([
    csv().fromFile(`${__dirname}/assets/unix_liens_rome_referentiels_v337_utf8.csv`),
    csv().fromFile(`${__dirname}/assets/unix_referentiel_activite_v337_utf8.csv`),
    csv().fromFile(`${__dirname}/assets/unix_referentiel_competence_v337_utf8.csv`)
  ]);

  const findActivity = (code_ogr) => find(activities, {code_ogr});
  const lazyFindActivity = memoize(findActivity);
  const findSkill = (code_ogr) => find(skills, {code_ogr});
  const lazyFindSkill = memoize(findSkill);

  // if (await existAsync(`${__dirname}/../build/activities.json`))
  const activityLabels = activities.reduce((soFar, activity) => {
    soFar[activity.code_ogr] = activity.libelle_activite;
    return soFar;
  }, {});
  await writeFileAsync(`${__dirname}/../build/activities.json`, JSON.stringify(activityLabels, null, 2));

  const skillLabels = skills.reduce((soFar, skill) => {
    soFar[skill.code_ogr] = skill.libelle_competence;
    return soFar;
  }, {});
  await writeFileAsync(`${__dirname}/../build/skills.json`, JSON.stringify(activityLabels, null, 2));

  d({link: links[0], activity: activities[0], skill: skills[0]});
  /*
  const linksByRomeCode = groupBy(links, 'code_rome');
  const romeCodeActivities = Object.keys(linksByRomeCode).reduce((soFar, romeCode) => {
    const subLinks = linksByRomeCode[romeCode];

    const activityLinks = sortBy(filter(subLinks, {code_ref_rubrique: '9'}), ['position_bloc']).map(link => {
      const {code_ogr} = link;
      const activity = lazyFindActivity(code_ogr);
      return {value: activity.code_ogr, label: activity.libelle_activite};
    });
    soFar[romeCode] = activityLinks;
    return soFar;
  }, {});
  await writeFileAsync(`${__dirname}/../build/profession_activities.json`, JSON.stringify(romeCodeActivities, null, 2));

  const romeCodeSkills = Object.keys(linksByRomeCode).reduce((soFar, romeCode) => {
    const subLinks = linksByRomeCode[romeCode];

    const skillLinks = sortBy(filter(subLinks, {code_ref_rubrique: '10'}), ['position_bloc']).map(link => {
      const {code_ogr} = link;
      const skill = lazyFindSkill(code_ogr);
      return {value: skill.code_ogr, label: skill.libelle_competence};
    });
    soFar[romeCode] = skillLinks;
    return soFar;
  }, {});
  await writeFileAsync(`${__dirname}/../build/profession_skills.json`, JSON.stringify(romeCodeSkills, null, 2));

  const romeCodeDetails = Object.keys(linksByRomeCode).reduce((soFar, romeCode) => {
    const subLinks = linksByRomeCode[romeCode];

    const activityLinks = sortBy(filter(subLinks, {code_ref_rubrique: '9'}), ['position_bloc']).map(link => {
      const {code_ogr} = link;
      const activity = lazyFindActivity(code_ogr);
      return {value: activity.code_ogr, label: activity.libelle_activite};
    });

    const skillLinks = sortBy(filter(subLinks, {code_ref_rubrique: '10'}), ['position_bloc']).map(link => {
      const {code_ogr} = link;
      const skill = lazyFindSkill(code_ogr);
      const parent = skill.position_bloc;
      return {value: skill.code_ogr, label: skill.libelle_competence, parent};
    });
    soFar[romeCode] = {activities: activityLinks, skills: skillLinks};
    return soFar;
  }, {});
  await writeFileAsync(`${__dirname}/../build/profession_details.json`, JSON.stringify(romeCodeDetails, null, 2));
  */

  const romeCodeDetails = Object.keys(linksByRomeCode).reduce((soFar, romeCode) => {
    const subLinks = linksByRomeCode[romeCode];

    const skillLinks = sortBy(filter(subLinks, {code_ref_rubrique: '10'}), ['position_bloc']).map((link) => {
      const {code_ogr} = link;
      const skill = lazyFindSkill(code_ogr);
      const parentActivity = romeCodeActivities[romeCode][link.position_bloc * 1];
      return {
        value: skill.code_ogr,
        label: skill.libelle_competence,
        parent: parentActivity ? parentActivity.value : null
      };
    });
    soFar[romeCode] = skillLinks;
    return soFar;
  }, {});
  await writeFileAsync(
    `${__dirname}/../build/profession_skills_with_parent_activity.json`,
    JSON.stringify(romeCodeDetails, null, 2)
  );
};
