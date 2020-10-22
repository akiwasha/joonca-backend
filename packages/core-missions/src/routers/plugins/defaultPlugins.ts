import {/* queryPlugin, */ shortIdPlugin, createdByPlugin} from '@mongozest/resource';
import {resolveShortIdPlugin} from './resolveShortIdPlugin';

export const defaultPlugins = [shortIdPlugin, createdByPlugin, resolveShortIdPlugin];
