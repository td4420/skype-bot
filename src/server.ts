import { App } from '@/app';
import { MessageRoute } from '@routes/message.route';
import { ValidateEnv } from '@utils/validateEnv';

ValidateEnv();

const app = new App([new MessageRoute()]);

app.listen();
