import useragent from 'useragent';
// @types
import {Request, Response, NextFunction} from 'express';

const getBrowserInfo = (userAgent: string) => {
  const {family, major, minor, patch, device, os} = useragent.parse(userAgent).toJSON();
  return {browser: {family, major, minor, patch}, device, os};
};

export const deviceTrackingMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const currentDate = new Date();
  const userAgent = req.get('user-agent');
  const {_currentStrategy: currentStrategy} = req._passport;
  if (currentStrategy === 'api-key') {
    next();
    return;
  }
  if (req.session) {
    if (userAgent) {
      const {devices = []} = req.session;
      const currentDevice = devices.find((device) => device.userAgent === userAgent);
      if (!currentDevice) {
        const newDevice = {
          ...getBrowserInfo(userAgent),
          userAgent: userAgent,
          lastSeen: currentDate,
          lastIp: req.ip,
          createdAt: currentDate
        };
        devices.push(newDevice);
      } else {
        currentDevice.lastSeen = currentDate;
        currentDevice.lastIp = req.ip;
      }
      // Break reference to handle default
      req.session.devices = devices.slice();
    }
    req.session.lastPath = req.path;
    req.session.lastSeen = currentDate;
    req.session.lastIp = req.ip;
    if (!req.session.firstPath) {
      req.session.firstPath = req.path;
    }
    if (!req.session.firstSeen) {
      req.session.firstSeen = currentDate;
    }
    if (!req.session.firstIp) {
      req.session.firstIp = req.ip;
    }
    // req.session.save(err => {}); // force resave (as resave === false in createRedis options)
  }
  next();
};

export const sessionMiddlewareConditions = (middleware: Function) => (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (['/', '/healthz', '/robots.txt'].includes(req.path)) {
    next();
  } else {
    middleware(req, res, next);
  }
};

/*
      "device_id": "0b8633ed-2b7d-4048-98b3-8b860f19bf67",
      "device_type": "browser",
      "push_token": null,
      "last_visit_city": null,
      "last_visit_region": null,
      "last_visit_country": null,
      "last_visit_ip": "90.127.46.119",
      "last_visit_browser": "Chrome",
      "last_visit_os": "Mac OS X",
      "last_visit_device_type": "Desktop",
      "last_visit_user_agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.3538.77 Safari/537.36",
      "last_visit_created_at": "2018-11-09T16:23:32.399Z"
      */
