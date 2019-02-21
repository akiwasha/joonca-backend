import logger, {setLoggerPrefix} from '@joonca/utils-logger';
import {PACKAGE_NAME} from 'src/config/env';

setLoggerPrefix(`🚕 ${PACKAGE_NAME.split('/')[1]} - `);
export default logger;
