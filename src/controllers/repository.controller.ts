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
}

export default RepositoryController;
