import { App } from '@/app';
import { MessageRoute } from '@routes/message.route';
import { ValidateEnv } from '@utils/validateEnv';
import { ConversationRoute } from '@/routes/conversation.router';
import { CronRoute } from '@/routes/cron.router';
import { RepositoryRoute } from '@/routes/repository.router';
import { CommandRoute } from './routes/commands.router';

ValidateEnv();

const app = new App([new MessageRoute(), new ConversationRoute(), new CronRoute(), new RepositoryRoute(), new CommandRoute()]);

app.listen();
