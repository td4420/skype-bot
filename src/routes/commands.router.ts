import { CommandController } from '@/controllers/commands.controller';
import { AuthMiddleware } from '@/middlewares/auth.middleware';
import { Routes } from '@interfaces/routes.interface';
import { Router } from 'express';

export class CommandRoute implements Routes {
  public path = '/commands';
  public router = Router();
  public commandController = new CommandController();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.get(this.path, AuthMiddleware, this.commandController.getList);
    this.router.get(`${this.path}/:id`, AuthMiddleware, this.commandController.getById);
    this.router.post(`${this.path}/update/:id`, AuthMiddleware, this.commandController.updateCommand);
    this.router.post(`${this.path}/create`, AuthMiddleware, this.commandController.createCommand);
    this.router.post(`${this.path}/delete`, AuthMiddleware, this.commandController.deleteCommand);
  }
}
