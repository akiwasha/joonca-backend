// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model, Schema} from '@mongozest/core';
import type {Organization} from '@joonca/typings';
import validator from 'validator';
import {addressSchema, legalEntitySchema} from './schemas';
import {defaultPlugins} from './plugins';

const {isEmail, isMobilePhone} = validator;

const isValidMobilePhone = (value: string): boolean => isMobilePhone(value, 'fr-FR');

const DEFAULT_APPLICATION_DEADLINE_WINDOW = 2 * 864e5; // equal 2 days
const ONE_HOUR_IN_MILLISECONDS = 60 * 60 * 1000;
const MINIMUM_APPLICATION_DEADLINE_WINDOW = ONE_HOUR_IN_MILLISECONDS;

const schema: Schema<Organization> = {
  name: {bsonType: 'string', required: true},
  description: {bsonType: 'string', required: false},
  website: {bsonType: 'string', required: false},
  avatar: {bsonType: 'string', file: true, required: false},
  // legalName: {bsonType: 'string', required: true},
  // legalCountry: {bsonType: 'string', minLength: 3, maxLength: 3, validate: [isISO31661Alpha3, 'invalid nationality']},
  // legalForm: {bsonType: 'string', enum: ['EURL', 'SA', 'SARL', 'SAS']},
  // legalSector: {bsonType: 'string'},
  // legalNumber: {bsonType: 'string'},
  // legalRegistrationDate: {bsonType: 'date'},
  // legalShareCapitalCents: {bsonType: 'long'},
  // legalShareCapital: {bsonType: 'double'},
  contactEmail: {bsonType: 'string', required: true, pattern: '^.+@.+$', validate: [isEmail, 'invalid email']},
  supportEmail: {bsonType: 'string', required: false, pattern: '^.+@.+$', validate: [isEmail, 'invalid email']},
  invoiceEmail: {bsonType: 'string', required: false, pattern: '^.+@.+$', validate: [isEmail, 'invalid email']},
  supportPhoneNumber: {
    bsonType: 'string',
    required: false,
    pattern: '^(\\+?33|0)[1234567]\\d{8}$',
    validate: [isValidMobilePhone, 'invalid phone number']
  },
  legal: legalEntitySchema, // @TODO rename
  address: addressSchema,
  applicationDeadlineWindow: {
    bsonType: 'int',
    required: false,
    default: DEFAULT_APPLICATION_DEADLINE_WINDOW,
    minimum: MINIMUM_APPLICATION_DEADLINE_WINDOW
  }
};

const plugins = [...defaultPlugins];

export default class OrganizationModel extends Model<Organization> {
  static modelName = 'Organization';
  static schema = schema;
  static plugins = plugins;
}

/*
// qonto
{
  "meta": {"current_page": 1, "next_page": null, "prev_page": null, "total_pages": 1, "total_count": 1, "per_page": 25},
  "organizations": [
    {
      "labels": [
        {
          "id": "8ad6ffb5-09bf-4c29-82ce-9e36a318e9f4",
          "name": "France",
          "color": null,
          "parent_id": null,
          "label_list_id": "91123925-f243-4b9e-8c73-b9153d7ff373",
          "organization_id": "5e9b98a7-74fb-4780-beed-a0e5cb928be2",
          "deleted_at": null,
          "created_at": "2018-09-10T07:38:02.244Z",
          "updated_at": "2018-09-10T07:38:02.244Z",
          "rank": null
        }
      ],
      "label_lists": [
        {
          "id": "91123925-f243-4b9e-8c73-b9153d7ff373",
          "name": "Pays",
          "color": "#6ce7d9",
          "parent_id": null,
          "label_list_id": null,
          "organization_id": "5e9b98a7-74fb-4780-beed-a0e5cb928be2",
          "deleted_at": null,
          "created_at": "2018-09-10T07:37:58.654Z",
          "updated_at": "2018-09-10T07:37:58.654Z",
          "rank": 1
        }
      ],
      "unlimited": true,
      "id": "5e9b98a7-74fb-4780-beed-a0e5cb928be2",
      "slug": "magenta-creations-6152",
      "name": "MAGENTA CREATIONS",
      "siren": "512550260",
      "legal_name": "MAGENTA CREATIONS",
      "legal_form": "SARL",
      "legal_sector": "6201Z",
      "legal_number": "51255026000016",
      "legal_registration_date": "2009-04-02",
      "legal_share_capital_cents": 100000,
      "legal_share_capital": 1000.0,
      "under_registration": false,
      "unreferenced": false,
      "contact_email": "olivier@mgcrea.io",
      "avatar_thumb": {
        "file_url": "https://qonto.s3.eu-central-1.amazonaws.com/production/uploads/organization/5e9b98a7-74fb-4780-beed-a0e5cb928be2/thumb.png?timestamp=1537894939"
      },
      "avatar": {
        "file_url": "https://qonto.s3.eu-central-1.amazonaws.com/production/uploads/organization/5e9b98a7-74fb-4780-beed-a0e5cb928be2/large.png?timestamp=1537894939"
      },
      "default_avatar_thumb": {
        "file_url": "https://qonto.s3.eu-central-1.amazonaws.com/production/uploads/organization/5e9b98a7-74fb-4780-beed-a0e5cb928be2/default_thumb.png?timestamp=1537894939"
      },
      "default_avatar": {
        "file_url": "https://qonto.s3.eu-central-1.amazonaws.com/production/uploads/organization/5e9b98a7-74fb-4780-beed-a0e5cb928be2/default_large.png?timestamp=1537894939"
      },
      "draft": false,
      "access_disabled": false,
      "kyb_status": "accepted",
      "contract_status": "signed",
      "deposit_capital_status": null,
      "address": {
        "contact_name": null,
        "first_line": "8 RUE DES ANCIENNES GRANGES",
        "second_line": null,
        "third_line": null,
        "zipcode": "78860",
        "city": "SAINT NOM LA BRETECHE",
        "country": "FR"
      },
      "hq_address": {
        "id": "19f8b4ce-bdee-4458-a3e6-6a40dcc32a94",
        "subject_id": "5e9b98a7-74fb-4780-beed-a0e5cb928be2",
        "subject_type": "Organization",
        "first_line": "8 RUE DES ANCIENNES GRANGES",
        "second_line": null,
        "third_line": null,
        "zipcode": "78860",
        "city": "SAINT NOM LA BRETECHE",
        "state": null,
        "created_at": "2018-01-20T07:32:26.620Z",
        "updated_at": "2018-01-20T07:32:26.620Z",
        "contact_name": null,
        "country": "FR",
        "address_type": "headquarter"
      },
      "memberships_count": 1,
      "active_memberships_count": 1,
      "cards_count": 2,
      "membership_ids": ["c9113c6b-be56-454a-a031-e42c50cf32e5"],
      "original_price_plan_code": "essential",
      "original_voucher_code": null,
      "created_at": "2018-01-20T07:32:26.609Z",
      "fx_status": "fx_approved",
      "requests_count": 0,
      "with_debit_card": true,
      "features": [],
      "vat_rates_categories": [0.0, 2.1, 5.5, 10.0, 20.0, -1.0],
      "referral_code": "n0ctyp",
      "referral_url": "https://qonto.eu/r/n0ctyp",
      "referral_reward_amount_cents": 1000,
      "referral_reward_amount_currency": "EUR"
    }
  ],
  "memberships": [
    {
      "id": "c9113c6b-be56-454a-a031-e42c50cf32e5",
      "email": "olivier@mgcrea.io",
      "phone_number": "+33605226225",
      "gender": "male",
      "nationality": "FR",
      "title": "Représentant légal",
      "documents_to_upload": false,
      "first_name": "Olivier",
      "last_name": "Louvignes",
      "full_name": "Olivier Louvignes",
      "birthdate": "1986-02-22",
      "birth_city": "Le Chesnay",
      "birth_country": "FR",
      "birth_zipcode": "78150",
      "team": "executive",
      "role": "owner",
      "draft": false,
      "status": "active",
      "kyc_status": "accepted",
      "unrevokable": false,
      "revoked_at": null,
      "cards_count": 2,
      "avatar_thumb": {
        "file_url": "https://qonto.s3.eu-central-1.amazonaws.com/production/uploads/user/71c15f55-d64b-47b7-9ab3-c63e6d251775/thumb.png?timestamp=1536655717"
      },
      "avatar": {
        "file_url": "https://qonto.s3.eu-central-1.amazonaws.com/production/uploads/user/71c15f55-d64b-47b7-9ab3-c63e6d251775/large.png?timestamp=1536655717"
      },
      "address": {
        "contact_name": null,
        "first_line": "15 Rue Diderot",
        "second_line": "",
        "third_line": null,
        "zipcode": "78110",
        "city": "Le Vésinet",
        "country": "FR"
      },
      "created_at": "2018-01-20T07:32:26.697Z",
      "user_id": "71c15f55-d64b-47b7-9ab3-c63e6d251775",
      "organization_id": "5e9b98a7-74fb-4780-beed-a0e5cb928be2",
      "rejected_document_types": {},
      "onboarded_card": true,
      "quick_filters": null,
      "requests_count": 0,
      "with_debit_card": true
    }
  ]
}
*/

/*
// bruce
{
  "objectId": "6WT0OQTYTT",
  "name": "GENIE ELECTRIQUE ET THERMIQUE",
  "presentation": "Il n'y a aucune information sur cette entreprise pour le moment.",
  "createdAt": "2018-05-24T02:04:33.696Z",
  "updatedAt": "2018-08-06T18:34:43.075Z",
  "tags": ["6wt0oqtytt", "genie", "electrique", "et", "thermique"],
  "prospect": true,
  "ACL": {
    "2yLioKkhmr": {
      "read": true,
      "write": true
    },
    "*": {
      "read": true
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
  "className": "Organization"
}
*/
