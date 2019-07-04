import logger from '@joonca/utils-logger';
export * from '@joonca/utils-logger';
import {PACKAGE_NAME, PACKAGE_VERSION, PACKAGE_ICON} from 'src/config/env';

const [appname, facility] = PACKAGE_NAME.slice(1).split('/');
export default logger.child({appname, facility, version: PACKAGE_VERSION, icon: PACKAGE_ICON});
