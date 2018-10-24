import bodyParser from 'body-parser';
import express from 'express';
// @types
import {Application} from 'express';

export default (app: Application) => {
  app.use(express.static('public'));
  // Populate `req.body` with the parsed querystring with qs
  app.use(bodyParser.urlencoded({extended: true}));
  // Populate `req.body` with the parsed body, or an empty object ({}) if there was no body to parse
  app.use(bodyParser.json({limit: '16mb'}));
  // Populate `req.body` for custom upload
  app.use(
    bodyParser.raw({
      limit: '16mb',
      type: ['image/*', 'video/*', 'audio/*', 'application/octet-stream']
    })
  );
};
