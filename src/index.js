import { runReport } from './runner.js';

runReport({ reportType: 'weekly' }).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
