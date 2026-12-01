// Worker bootstrap for the sealed games: enable TypeScript via tsx, then load the worker.
import { register } from 'tsx/esm/api';
register();
await import('./sealed-worker.ts');
