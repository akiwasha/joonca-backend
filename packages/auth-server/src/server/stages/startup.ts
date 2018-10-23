import bodyParser from 'body-parser';
// @types
import {Application} from 'express';

export default (app: Application) => {
  // Populate `req.body` with the parsed querystring with qs
  app.use(bodyParser.urlencoded({extended: true}));
  // Populate `req.body` with the parsed body, or an empty object ({}) if there was no body to parse
  app.use(bodyParser.json({limit: '16mb'}));
};
