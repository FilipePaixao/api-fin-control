import './configuration/dotenv';
import { createServer } from './application/server/create-server';
import { PORT } from './configuration/env-constants/env.constants';
import { validateEnv } from './configuration/env-constants/validate-env';

validateEnv();
createServer().start(PORT);
