// import createError from 'http-errors';
// import {Strategy} from 'passport';
// import jwt from 'jsonwebtoken';

// export default class JwtStrategy extends Strategy {
//   name = 'jwt';
//   constructor({db}) {
//     super();
//     this.$db = db;
//   }
//   authenticate(req, options) {
//     const {authorization} = req.headers;
//     if (!authorization || !/^Bearer +/.test(authorization)) {
//       this.error(createError(400, 'Missing token'));
//       return;
//     }
//     const token = authorization.split('Bearer ')[1];
//     const payload = jwt.decode(token);
//     if (!payload || !payload.sub) {
//       this.error(createError(401, 'Invalid token'));
//       return;
//     }

//     const User = this.$db.model('User');
//     const Team = this.$db.model('Team');
//     User.findById(payload.sub, '+settings.bookmarks +settings.locale +settings.landingPage')
//       .populate('provider', 'name type publicKey')
//       .populate({path: 'grantedControllers.role', model: 'Role'})
//       .populate({path: 'grantedControllers.children.role', model: 'Role'})
//       .then((user) => {
//         if (!user) {
//           throw new Error('Invalid credentials');
//         }
//         // @NOTE Populating team doesn't populate role in grantedControllers
//         return Team.findById(user.team)
//           .populate({path: 'grantedControllers.role', model: 'Role'})
//           .populate({path: 'grantedControllers.children.role', model: 'Role'})
//           .then((team) => { user.team = team; })
//           .return(user);
//       })
//       .then((user) => {
//         if (user.isBlocked) {
//           throw new Error('User blocked');
//         }
//         if (user.passwordExpiresAt && user.passwordExpiresAt < Date.now()) {
//           throw new Error('Password expired');
//         }
//         return user;
//       })
//       .then(user => [user, user.provider.verifyJwtAsync(token)])
//       .spread((user/* , payload */) => {
//         // @NOTE /!\ must be aligned with other strategies (local) and deserializeUser returned user
//         this.success(user, {message: 'OK'});
//       })
//       .catch((err) => {
//         this.error(createError(401, err.message));
//       });
//   }
// }
