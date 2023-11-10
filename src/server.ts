import { App } from '@/app';
import { MessageRoute } from '@routes/message.route';
import { ValidateEnv } from '@utils/validateEnv';
import { ConversationRoute } from '@/routes/conversation.router';
import { CronRoute } from '@/routes/cron.router';

ValidateEnv();

const app = new App([new MessageRoute(), new ConversationRoute(), new CronRoute()]);

app.listen();
