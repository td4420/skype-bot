import 'reflect-metadata';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import hpp from 'hpp';
import morgan from 'morgan';
import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { NODE_ENV, PORT, LOG_FORMAT, ORIGIN, CREDENTIALS } from '@config';
import { Routes } from '@interfaces/routes.interface';
import { ErrorMiddleware } from '@middlewares/error.middleware';
import { logger, stream } from '@utils/logger';
import amqplib, { Channel, Connection } from 'amqplib';
import { OpenAIService } from '@/services/openAI.service';
import { CHAT_WITH_AI_QUEUE, CHECK_BRANCH_INVALID_QUEUE, DEPLOY_QUEUE, REGISTER_REPOSITORY_QUEUE } from '@/utils/const';
import MessageService from '@/services/message.service';
import CronService from '@/services/cron.service';

export class App {
  public app: express.Application;
  public env: string;
  public port: string | number;
  private messageService = new MessageService();
  private openAIService = new OpenAIService();
  private channel: Channel;
  private connection: Connection;
  private cronService = new CronService();

  constructor(routes: Routes[]) {
    this.app = express();
    this.env = NODE_ENV || 'development';
    this.port = PORT || 3000;

    this.initializeMiddlewares();
    this.initializeRoutes(routes);
    this.initializeSwagger();
    this.initializeErrorHandling();
    this.cronService.initCron();
    this.listenQueue();
  }

  public listen() {
    this.app.listen(this.port, () => {
      logger.info(`=================================`);
      logger.info(`======= ENV: ${this.env} =======`);
      logger.info(`🚀 App listening on the port ${this.port}`);
      logger.info(`=================================`);
    });
  }

  public getServer() {
    return this.app;
  }

  private async listenQueue() {
    this.connection = await amqplib.connect(process.env.AMQP_URL);
    this.channel = await this.connection.createChannel();
    await this.listenAIQueue();
    await this.listenBranchQueue();
    await this.listenRegisterRepoQueue();
    await this.listenDeployQueue();
  }

  private async listenAIQueue() {
    await this.channel.assertQueue(CHAT_WITH_AI_QUEUE);
    await this.channel.consume(CHAT_WITH_AI_QUEUE, async data => {
      const queueData = JSON.parse(`${Buffer.from(data.content)}`);
      const { message: question, conversationReference } = queueData;
      if (question && conversationReference) {
        const message = await this.openAIService.chatWithAI(queueData.message);
        await this.messageService.continueConversation(conversationReference, message);
      }
      this.channel.ack(data);
    });
  }

  private async listenBranchQueue() {
    await this.channel.assertQueue(CHECK_BRANCH_INVALID_QUEUE);
    await this.channel.consume(CHECK_BRANCH_INVALID_QUEUE, async data => {
      const queueData = JSON.parse(`${Buffer.from(data.content)}`);
      const { day, conversationReference, messageId } = queueData;
      if (day && conversationReference && messageId) {
        await this.messageService.handleListInvalidBranch(conversationReference, day, messageId);
      }
      this.channel.ack(data);
    });
  }

  private async listenDeployQueue() {
    await this.channel.assertQueue(DEPLOY_QUEUE);
    await this.channel.consume(DEPLOY_QUEUE, async data => {
      const queueData = JSON.parse(`${Buffer.from(data.content)}`);
      const { sourceBranch, destinationBranch, conversationReference, messageId } = queueData;
      if (sourceBranch && destinationBranch && conversationReference && messageId) {
        await this.messageService.handleDeployCloud(sourceBranch, destinationBranch, conversationReference, messageId)
      }
      this.channel.ack(data);
    })
  }

  private async listenRegisterRepoQueue() {
    await this.channel.assertQueue(REGISTER_REPOSITORY_QUEUE);
    await this.channel.consume(REGISTER_REPOSITORY_QUEUE, async data => {
      const queueData = JSON.parse(`${Buffer.from(data.content)}`);
      const { repoFullName, conversationReference } = queueData;
      if (repoFullName && conversationReference) {
        await this.messageService.handleRegisterRepositoryQueue(conversationReference, repoFullName);
      }
      this.channel.ack(data);
    });
  }

  private initializeMiddlewares() {
    this.app.use(morgan(LOG_FORMAT, { stream }));
    this.app.use(cors({ origin: ORIGIN, credentials: CREDENTIALS }));
    this.app.use(hpp());
    this.app.use(helmet());
    this.app.use(compression());
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
    this.app.use(cookieParser());
  }

  private initializeRoutes(routes: Routes[]) {
    routes.forEach(route => {
      this.app.use('/', route.router);
    });
  }

  private initializeSwagger() {
    const options = {
      swaggerDefinition: {
        info: {
          title: 'REST API',
          version: '1.0.0',
          description: 'Example docs',
        },
      },
      apis: ['swagger.yaml'],
    };

    const specs = swaggerJSDoc(options);
    this.app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));
  }

  private initializeErrorHandling() {
    this.app.use(ErrorMiddleware);
  }
}
