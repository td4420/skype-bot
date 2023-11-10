import { Router } from 'express';
import { Routes } from '@interfaces/routes.interface';
import CronController from '@/controllers/cron.controller';

export class CronRoute implements Routes {
  public path = '/crons';
  public router = Router();
  public cronController = new CronController();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.get(this.path, this.cronController.getList);
    this.router.get(`${this.path}/:id`, this.cronController.getById);
    this.router.post(`${this.path}/create`, this.cronController.createNewSchedule);
    this.router.post(`${this.path}/update`, this.cronController.updateNewSchedule);
  }
}
