// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model, schemaFakerPlugin, Schema, ObjectId} from '@mgcrea/mongozest';
import {isEmail, isISO31661Alpha2, isISO31661Alpha3, isMobilePhone, isURL} from 'validator';

import defaultPlugins from './plugins/defaultPlugins';
import workerLifecycleBehavior from './plugins/workerLifecycleBehavior';
import workerProfileBehavior from './plugins/workerProfileBehavior';
import {
  bankAccountSchema,
  certificateSchema,
  experienceSchema,
  languagesSchema,
  legalEntitySchema,
  licensesSchema,
  placeSchema,
  weekdaySlotsSchema,
  workerProviderSchema,
  legalIdentitySchema
} from './schemas';

// const isValidMobilePhone = (value: any) => isMobilePhone(value, ['fr-FR']);

type WorkerExperience = {[s: string]: any};
type WorkerCertificate = {[s: string]: any};
type WorkerLicenses = {[s: string]: any};
type WorkerLanguages = {[s: string]: any};

interface Document {
  _id?: ObjectId;
}

// export interface MissionSchema extends MissionSchemaDatesProps, MissionSchemaStatusProps, CreatedByPluginProps {
export interface Worker extends Document {
  user: ObjectId;
  birthDate: Date;
  nationality: string;
  gender: string;
  experiences?: WorkerExperience[];
  certificates?: WorkerCertificate[];
  licences?: WorkerLicenses;
  languages?: WorkerLanguages;
  qualities?: ObjectId[];
  [s: string]: any;
}

const schema: Schema<Worker> = {
  user: {bsonType: 'objectId', required: true, ref: 'User', index: {unique: true}},
  birthDate: {bsonType: 'date'},
  // birthCountry: {bsonType: String, validate: [isISO31661Alpha3, 'invalid country']},
  nationality: {
    bsonType: 'string',
    required: true,
    minLength: 2,
    maxLength: 2,
    validate: [isISO31661Alpha2, 'invalid nationality']
  },
  gender: {bsonType: 'string', required: true, enum: ['male', 'female']},
  experiences: {bsonType: 'array', default: [], items: experienceSchema},
  certificates: {bsonType: 'array', default: [], items: certificateSchema},
  licenses: licensesSchema,
  languages: languagesSchema,
  qualities: {bsonType: 'array', default: [], items: {bsonType: 'objectId', ref: 'Quality'}},
  availableSlots: weekdaySlotsSchema,
  availableRegions: {bsonType: 'array', default: [], items: {bsonType: 'string'}},
  bankAccount: bankAccountSchema,
  homePlace: placeSchema,
  legalStatus: {bsonType: 'string', enum: ['none', 'pending', 'done']},
  legalEntity: legalEntitySchema,
  legalIdentity: legalIdentitySchema,
  hasAcceptedTerms: {bsonType: 'bool', required: false},
  hasAcceptedTermsAt: {bsonType: 'date', required: false},
  hasAcceptedTerms: {bsonType: 'bool', required: false},
  hasAcceptedTermsAt: {bsonType: 'date', required: false},
  hasAcceptedPrivacy: {bsonType: 'bool', required: false},
  hasAcceptedPrivacyAt: {bsonType: 'date', required: false},
  providers: {
    bsonType: 'object',
    additionalProperties: false,
    properties: {
      ivalis: workerProviderSchema
    },
    default: {}
  }
};

const plugins = [workerProfileBehavior, workerLifecycleBehavior, ...defaultPlugins];

export default class WorkerModel extends Model {
  static modelName = 'Worker';
  static schema = schema;
  static plugins = plugins;
}

/*
```json
{
  "firstName": "Olivier",
  "lastName": "Louvignes",
  "email": "olouvignes@gmail.com",
  "phoneNumber": "+33605226225",
  "nationality": "FRA",
  "gender": "male",
  "experiences": [
    {
      "category": "M17",
      "isUnderway": false,
      "startDate": "2006-06-14T16:50:17.780Z",
      "organization": "Carlipa",
      "designation": "10273",
      "title": "Assistant Direction Marketing",
      "location": "Saint Nom La Bretèche, France",
      "summary": "Durant ce stage j'ai pu me former aux outils Microsoft Office.\nJ'ai aussi découvert le processus d'élaboration d'une offre produit.",
      "endDate": "2006-09-14T16:50:47.222Z"
    }
  ],
  "certificates": [
    {
      "degree": "MSG",
      "field": "Management",
      "organization": "EDHEC Business School",
      "year": 2008,
      "title": "Master in Management",
      "location": "Lille, France",
      "summary": "Durant cette formation j'ai pu me former au Management.\nJ'ai aussi découvert le processus d'élaboration d'une offre produit."
    }
  ],
  "licences": {
    "auto": 2013
  },
  "languages": {
    "fr": "C2",
    "en": "C1"
  },
  "qualities": [
    "7"
  ],
  "prefix": "FR"
}
```
*/

/*
```json

{
  startDate
  endDate
}

{
  "skills": [
    {"_id": "5bcd931eb94a7424adf35827", "title": "Office", "tag": "office", "added": 6},
    {"_id": "5bcf08ddb22aef5a05f7ddc2", "title": " Inventaire", "tag": " inventaire", "added": 20},
    {"_id": "5beaa1a860cd79788abd513d", "title": "React.js", "tag": "react.js", "added": 3},
    {"_id": "5beaa1b460cd79788abd5140", "title": "Foofo", "tag": "foofo", "added": 1},
    {"_id": "5beaa1ff60cd79788abd5148", "title": "Google Tag Manager", "tag": "google tag manager", "added": 3}
  ]
}
{"type": "languages", "data": [{"level": "Avancé (pro)", "language": "Anglais", "_id": "5beb548c2ddf1b4c77eccd3f"}]}
{
  "type": "formations",
  "data": [
    {
      "fromDate": "2008-11-12T23:00:00.000Z",
      "company": {
        "name": "EDHEC Business School",
        "domain": "edhec.edu",
        "logo": "https://logo.clearbit.com/edhec.edu"
      },
      "toDate": "2013-11-12T23:00:00.000Z",
      "ongoing": false,
      "description": "Lille",
      "certificate": "Master ",
      "domain": "Commerce et gestion",
      "_id": "5beb537e2ddf1b4c77eccd3c"
    }
  ]
}
{
  "type": "experiences",
  "data": [
    {
      "_id": "5beb54812ddf1b4c77eccd3e",
      "skills": [{"_id": "5bcd931eb94a7424adf35827", "title": "Office", "tag": "office", "added": 6}],
      "company": {"name": "Carlipa"},
      "description": "Description",
      "fromDate": "2015-11-11T23:00:00.000Z",
      "ongoing": false,
      "post": "Assistant Marketing",
      "domains": [
        {
          "category": "Vente et Marketing",
          "active": true,
          "subCategories": [
            {"category": "Animation commerciale", "active": true},
            {"category": "Street Marketing", "active": false},
            {"category": "Téléprospection", "active": false},
            {"category": "Enquêtes / Visite mystère", "active": false},
            {"category": "Vente en magasin", "active": false},
            {"category": "Excel", "active": true}
          ],
          "index": 0
        },
        {
          "category": "Évènementiel",
          "active": false,
          "subCategories": [
            {"category": "Accueil", "active": false},
            {"category": "Réceptionniste", "active": false},
            {"category": "Animation", "active": false},
            {"category": "Service", "active": false}
          ],
          "index": 1
        },
        {
          "category": "Extra Restauration",
          "active": false,
          "subCategories": [
            {"category": "Cuisine", "active": false},
            {"category": "Bar", "active": false},
            {"category": "Service", "active": false},
            {"category": "Nettoyage / Plonge", "active": false}
          ],
          "index": 2
        },
        {
          "category": "Logistique",
          "active": false,
          "subCategories": [
            {"category": "Préparation de commandes", "active": false},
            {"category": "Manutention", "active": false},
            {"category": "Montage / Démontage", "active": false},
            {"category": "Inventaire", "active": false}
          ],
          "index": 3
        },
        {
          "category": "Administratif",
          "active": false,
          "subCategories": [
            {"category": "Gestion de BDD / Archives", "active": false},
            {"category": "Support client", "active": false},
            {"category": "Saisie de données", "active": false},
            {"category": "Rédaction / Traduction", "active": false}
          ],
          "index": 4
        },
        {"category": "Autre", "active": false, "subCategories": [], "index": 5}
      ],
      "toDate": "2012-11-06T23:00:00.000Z"
    }
  ]
}

{
	"results": [{
		"objectId": "LOxtdUrLzK",
		"field": "en",
		"worker": {
			"__type": "Pointer",
			"className": "_User",
			"objectId": "oupm4F6OL3"
		},
		"category": "language",
		"degree": "full-professional",
		"creation": {
			"__type": "Pointer",
			"className": "Event",
			"objectId": "WZIURV2UOw"
		},
		"createdAt": "2018-08-31T13:06:26.074Z",
		"updatedAt": "2018-11-13T20:41:08.384Z",
		"language": {
			"__type": "Pointer",
			"className": "Language",
			"objectId": "mHj87xgJxk"
		},
		"title": "Anglais"
	}, {
		"objectId": "M0UmC5dGVo",
		"startingAt": {
			"__type": "Date",
			"iso": "2018-01-01T00:00:00.000Z"
		},
		"skills_raw": ["Mes compétences"],
		"summary": "Mon résumé",
		"worker": {
			"__type": "Pointer",
			"className": "_User",
			"objectId": "oupm4F6OL3"
		},
		"organization": "Carlipa",
		"position": {
			"objectId": "59BBgtXIof",
			"createdAt": "2016-02-12T20:20:43.663Z",
			"updatedAt": "2018-05-22T14:35:11.657Z",
			"shortName_fr": "Chef accessoiriste",
			"name_fr": "Chef accessoiriste",
			"ogr": 12002,
			"job": {
				"__type": "Pointer",
				"className": "Job",
				"objectId": "SDyIDxzdS1"
			},
			"feature": {
				"__type": "Pointer",
				"className": "Feature",
				"objectId": "6eG1dc4Ov6"
			},
			"tags": ["chef-accessoiriste"],
			"name_fr_m": "Chef accessoiriste",
			"name_fr_f": "Chef accessoiriste",
			"__type": "Object",
			"className": "Position"
		},
		"title": "Chef accessoiriste",
		"category": "employment",
		"place": {
			"objectId": "DM193Y2hIz",
			"location": {
				"__type": "GeoPoint",
				"latitude": 48.854395,
				"longitude": 2.0164374
			},
			"country": "France",
			"streetName": "Rue de la Plaine",
			"town": "Saint-Nom-la-Bretèche",
			"postalCode": "78860",
			"streetNumber": "4",
			"name": "4 Rue de la Plaine, 78860 Saint-Nom-la-Bretèche, France",
			"createdAt": "2018-10-12T11:32:47.829Z",
			"updatedAt": "2018-10-12T11:32:47.829Z",
			"ACL": {
				"oupm4F6OL3": {
					"read": true,
					"write": true
				},
				"role:Administrator": {
					"read": true,
					"write": true
				},
				"role:Master": {
					"read": true,
					"write": true
				}
			},
			"__type": "Object",
			"className": "Place"
		},
		"creation": {
			"__type": "Pointer",
			"className": "Event",
			"objectId": "dy0qmMe2Db"
		},
		"job": {
			"__type": "Pointer",
			"className": "Job",
			"objectId": "SDyIDxzdS1"
		},
		"createdAt": "2018-10-12T11:32:48.747Z",
		"updatedAt": "2018-10-12T11:32:48.747Z"
	}, {
		"objectId": "B3CofiQgIR",
		"summary": "Tennis",
		"category": "interests",
		"worker": {
			"__type": "Pointer",
			"className": "_User",
			"objectId": "oupm4F6OL3"
		},
		"creation": {
			"__type": "Pointer",
			"className": "Event",
			"objectId": "GsYvqJyQvR"
		},
		"createdAt": "2018-08-31T13:24:16.776Z",
		"updatedAt": "2018-08-31T13:24:16.776Z"
	}, {
		"objectId": "B8ECGcC8e2",
		"worker": {
			"__type": "Pointer",
			"className": "_User",
			"objectId": "oupm4F6OL3"
		},
		"degree": "BCG",
		"category": "education",
		"organization": "Notre Dame",
		"title": "Scientifique",
		"education": {
			"__type": "Pointer",
			"className": "Education",
			"objectId": "1BCGPHY003"
		},
		"year": 2003,
		"creation": {
			"__type": "Pointer",
			"className": "Event",
			"objectId": "tERKuVfLf7"
		},
		"createdAt": "2018-08-31T13:24:00.181Z",
		"updatedAt": "2018-08-31T13:24:00.181Z"
	}, {
		"objectId": "vw0uBpH81e",
		"startingAt": {
			"__type": "Date",
			"iso": "2018-07-01T00:00:00.000Z"
		},
		"endingAt": {
			"__type": "Date",
			"iso": "2018-08-01T00:00:00.000Z"
		},
		"months": 1,
		"worker": {
			"__type": "Pointer",
			"className": "_User",
			"objectId": "oupm4F6OL3"
		},
		"organization": "Bateau Plus",
		"position": {
			"objectId": "QrDwdulAoY",
			"updatedAt": "2018-05-22T14:39:51.209Z",
			"name_fr": "Accastilleur-gréeur / Accastilleuse-gréeuse",
			"ogr": 10201,
			"shortName_fr": "Accastilleur·se-gréeur·se",
			"createdAt": "2016-02-12T20:20:36.464Z",
			"job": {
				"__type": "Pointer",
				"className": "Job",
				"objectId": "k9avaMe0eq"
			},
			"feature": {
				"__type": "Pointer",
				"className": "Feature",
				"objectId": "1iG95Dc1JB"
			},
			"tags": ["accastilleur-greeur"],
			"name_fr_m": "Accastilleur-gréeur",
			"name_fr_f": "Accastilleuse-gréeuse",
			"__type": "Object",
			"className": "Position"
		},
		"title": "Accastilleur-gréeur / Accastilleuse-gréeuse",
		"category": "employment",
		"summary": "Nettoyage réparation mécanique",
		"year": 2018,
		"place": {
			"objectId": "8OTlUZ9aAZ",
			"location": {
				"__type": "GeoPoint",
				"latitude": 44.652297000000004,
				"longitude": -1.1785016
			},
			"country": "France",
			"town": "Arcachon",
			"name": "Arcachon, France",
			"postalCode": "33120",
			"createdAt": "2018-08-31T13:23:12.669Z",
			"updatedAt": "2018-08-31T13:23:12.669Z",
			"ACL": {
				"oupm4F6OL3": {
					"read": true,
					"write": true
				},
				"role:Administrator": {
					"read": true,
					"write": true
				},
				"role:Master": {
					"read": true,
					"write": true
				}
			},
			"__type": "Object",
			"className": "Place"
		},
		"creation": {
			"__type": "Pointer",
			"className": "Event",
			"objectId": "X9ofCCZfvH"
		},
		"job": {
			"__type": "Pointer",
			"className": "Job",
			"objectId": "k9avaMe0eq"
		},
		"createdAt": "2018-08-31T13:23:12.874Z",
		"updatedAt": "2018-08-31T13:23:12.874Z"
	}, {
		"objectId": "b9mro6BCac",
		"worker": {
			"__type": "Pointer",
			"className": "_User",
			"objectId": "oupm4F6OL3"
		},
		"degree": "MSG",
		"category": "education",
		"organization": "Edhec",
		"title": "Management",
		"education": {
			"__type": "Pointer",
			"className": "Education",
			"objectId": "1MSGM17184"
		},
		"year": 2008,
		"creation": {
			"__type": "Pointer",
			"className": "Event",
			"objectId": "DJHd19fIUm"
		},
		"createdAt": "2018-08-29T09:01:00.116Z",
		"updatedAt": "2018-08-31T13:14:32.181Z",
		"summary": "Comptabilité / Management"
	}, {
		"objectId": "DejIVxJmdH",
		"startingAt": {
			"__type": "Date",
			"iso": "2004-06-01T00:00:00.000Z"
		},
		"endingAt": {
			"__type": "Date",
			"iso": "2004-09-01T00:00:00.000Z"
		},
		"months": 3,
		"worker": {
			"__type": "Pointer",
			"className": "_User",
			"objectId": "oupm4F6OL3"
		},
		"organization": "Carlipa",
		"position": {
			"objectId": "TMsNpXc52v",
			"createdAt": "2016-02-12T20:20:40.642Z",
			"updatedAt": "2018-05-22T14:40:34.803Z",
			"name_fr": "Assistant / Assistante chef de produit",
			"ogr": 11202,
			"shortName_fr": "Assistant·e chef de produit",
			"job": {
				"__type": "Pointer",
				"className": "Job",
				"objectId": "MJROWR2Twd"
			},
			"feature": {
				"__type": "Pointer",
				"className": "Feature",
				"objectId": "rpBUdSNWqP"
			},
			"tags": ["assistant-responsable-d-affaires", "assistant-chef-de-produit"],
			"name_fr_m": "Assistant chef de produit",
			"name_fr_f": "Assistante chef de produit",
			"__type": "Object",
			"className": "Position"
		},
		"title": "Assistant / Assistante chef de produit",
		"category": "internship",
		"year": 2004,
		"place": {
			"objectId": "ZmPkSxeUi3",
			"location": {
				"__type": "GeoPoint",
				"latitude": 48.849781,
				"longitude": 2.3994947
			},
			"country": "France",
			"streetName": "Rue de la Plaine",
			"town": "Paris",
			"postalCode": "75020",
			"streetNumber": "4",
			"name": "4 Rue de la Plaine, Paris, France",
			"createdAt": "2018-08-31T13:09:29.230Z",
			"updatedAt": "2018-08-31T13:12:32.343Z",
			"ACL": {
				"oupm4F6OL3": {
					"read": true,
					"write": true
				},
				"role:Administrator": {
					"read": true,
					"write": true
				},
				"role:Master": {
					"read": true,
					"write": true
				}
			},
			"__type": "Object",
			"className": "Place"
		},
		"creation": {
			"__type": "Pointer",
			"className": "Event",
			"objectId": "ghIAgBvTwP"
		},
		"job": {
			"__type": "Pointer",
			"className": "Job",
			"objectId": "MJROWR2Twd"
		},
		"createdAt": "2018-08-31T13:09:29.330Z",
		"updatedAt": "2018-08-31T13:12:32.470Z",
		"summary": "Analyse de la concurrence"
	}]
}


```
*/

/*
data: "/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAA"
fileName: "IMG_0001.JPG"
fileSize: 6209998
height: 2848
isVertical: false
latitude: 38.0374445
longitude: -122.80317833333334
origURL: "assets-library://asset/asset.JPG?id=106E99A1-4F6A-45A2-B320-B0AD4A8E8473&ext=JPG"
timestamp: "2011-03-13T00:17:25Z"
uri: "file:///Users/olivier/Library/Developer/CoreSimulator/Devices/2DB82042-BD95-4EB3-A17B-BE43EE71C4F6/data/Containers/Data/Application/838BC54D-6FEB-496D-A695-3A72CECF3174/Documents/images/A6D2583C-B3EC-405D-A193-1E92EE74D24E.jpg"
width: 4288
*/
