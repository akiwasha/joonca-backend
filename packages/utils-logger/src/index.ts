import logger from './bunyan';
import util from 'util';
import chalk from 'chalk';

export default logger;

global.d = (...args: any[]) => {
  const time = new Date().toISOString();
  util.log(
    chalk.white.bgRed(time) +
      ' - ' +
      chalk.red('break') +
      ': ' +
      util.inspect.call(null, args.length === 1 ? args[0] : args, false, 10, true)
  );
};

global.dd = (...args: any[]) => {
  global.d.apply(null, args);
  const stack = new Error().stack.split('\n');
  stack.splice(1, 1);
  util.log(stack.join('\n'));
  process.exit(1);
};
