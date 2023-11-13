import { Router } from 'express';
import { Routes } from '@interfaces/routes.interface';
import RepositoryController from '@/controllers/repository.controller';
import { AuthMiddleware } from '@/middlewares/auth.middleware';

export class RepositoryRoute implements Routes {
  public path = '/repositories';
  public router = Router();
  public repositoryController = new RepositoryController();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.get(this.path, AuthMiddleware, this.repositoryController.getList);
    this.router.get(`${this.path}/:id`, AuthMiddleware, this.repositoryController.getById);
    this.router.post(`${this.path}/update/:id`, AuthMiddleware, this.repositoryController.updateRepository);
  }
}
