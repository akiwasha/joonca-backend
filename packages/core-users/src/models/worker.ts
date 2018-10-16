// @docs https://github.com/hapijs/joi/blob/v13.7.0/API.md

import {Model} from '@mgcrea/mongodb-interface';
import {isEmail, isMobilePhone, isISO31661Alpha3, isURL} from 'validator';

const isValidMobilePhone = (value: any) => isMobilePhone(value, ['fr-FR']);

export default class Worker extends Model {
  static schema = {
    email: {type: String, validate: [isEmail, 'invalid email']},
    phoneNumber: {type: String, validate: [isValidMobilePhone, 'invalid phone number']},
    firstName: {type: String, trim: true, required: false},
    lastName: {type: String, trim: true, required: false},
    // birthCountry: {type: String, trim: true, validate: [isISO31661Alpha3, 'invalid country']},
    nationality: {type: String, trim: true, validate: [isISO31661Alpha3, 'invalid nationality']},
    gender: {type: String, enum: ['male', 'female']},
    // @TODO make schema
    avatar: {
      fileName: {type: String, trim: true, required: false},
      mimeType: {type: String, trim: true, required: false},
      url: {type: String, validate: [isURL, 'invalid url']}
    }
    // experiences
    // - employments
    // - internships
    // education
    // - courses
    // - degrees
    // languages
  };
}

/*
     return picstream.insertOne({
       owner_id: this.client.auth.user.id,
       url,
       file: {
         name: file.name,
         type: file.type
       },
       ETag: result.ETag,
       ts: new Date()
     })
     */

// candidacies
// assignments
// applications

/*
{
	"summary": "Mon résumé",
	"worker": {
		"__type": "Pointer",
		"className": "_User",
		"objectId": "oupm4F6OL3"
	},
	"startingAt": {
		"__type": "Date",
		"iso": "2018-01-01T00:00:00.000Z"
	},
	"organization": "Carlipa",
	"position": {
		"__type": "Pointer",
		"className": "Position",
		"objectId": "59BBgtXIof"
	},
	"title": "Chef accessoiriste",
	"category": "employment",
	"place": {
		"__type": "Pointer",
		"className": "Place",
		"objectId": "DM193Y2hIz"
	},
	"skills_raw": ["Mes compétences"]
}
*/
