import RepositoryService from '@/services/repository.service';
import { NextFunction, Request, Response } from 'express';

class RepositoryController {
  public repositoryService = new RepositoryService();

  public getList = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const conversations = await this.repositoryService.getList();
      res.status(200).json({ success: true, data: conversations, message: 'getAllConversation' });
    } catch (error) {
      next(error);
    }
  };

  public getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const schedule = await this.repositoryService.findUniqueRepository({
        where: {
          id: id,
        },
      });
      res.status(200).json({ success: true, data: schedule, message: 'findRepo' });
    } catch (error) {
      next(error);
    }
  };

  public updateRepository = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const token = req.body.token;
      const schedule = await this.repositoryService.updateRepository({
        where: {
          id: id,
        },
        data: {
          accessToken: token,
        },
      });
      res.status(200).json({ success: true, data: schedule, message: 'findRepo' });
    } catch (error) {
      next(error);
    }
  };
}

export default RepositoryController;
