import { Router } from 'express';
import { Routes } from '@interfaces/routes.interface';
import RepositoryController from '@/controllers/repository.controller';

export class RepositoryRoute implements Routes {
  public path = '/repositories';
  public router = Router();
  public repositoryController = new RepositoryController();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.get(this.path, this.repositoryController.getList);
  }
}
