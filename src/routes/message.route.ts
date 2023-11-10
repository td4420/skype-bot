import { Router } from 'express';
import { Routes } from '@interfaces/routes.interface';
import { MessageController } from '@/controllers/message.controller';

export class MessageRoute implements Routes {
  public path = '/api/messages';
  public router = Router();
  public messageController = new MessageController();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.post(this.path, this.messageController.listenMessage);
    this.router.post('/test-api', this.messageController.testEndpoint);
    this.router.post('/push-event', this.messageController.handleNewPushEvent);
  }
}
