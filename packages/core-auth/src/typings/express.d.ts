import User from 'src/models/user'

declare namespace Express {
  export interface Request {
    user?: {
      _id: User
    };
  }
}
