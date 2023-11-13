import { Router } from 'express';
import { Routes } from '@interfaces/routes.interface';
import CronController from '@/controllers/cron.controller';
import { AuthMiddleware } from '@/middlewares/auth.middleware';

export class CronRoute implements Routes {
  public path = '/crons';
  public router = Router();
  public cronController = new CronController();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.get(this.path, AuthMiddleware, this.cronController.getList);
    this.router.get(`${this.path}/:id`, AuthMiddleware, this.cronController.getById);
    this.router.post(`${this.path}/create`, AuthMiddleware, this.cronController.createNewSchedule);
    this.router.post(`${this.path}/update`, AuthMiddleware, this.cronController.updateNewSchedule);
  }
}
