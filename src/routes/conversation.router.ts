import { Router } from 'express';
import { Routes } from '@interfaces/routes.interface';
import { ConversationController } from '@/controllers/conversation.controller';
import { AuthMiddleware } from '@/middlewares/auth.middleware';

export class ConversationRoute implements Routes {
  public path = '/conversations';
  public router = Router();
  public conversationController = new ConversationController();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.get(this.path, AuthMiddleware, this.conversationController.getList);
    this.router.post(`${this.path}/status`, AuthMiddleware, this.conversationController.toggleStatus);
  }
}
