import ConversationService from '@/services/conversation.service';
import { NextFunction, Request, Response } from 'express';

export class ConversationController {
  public conversationService = new ConversationService();

  public getList = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const conversations = await this.conversationService.getList();
      res.status(200).json({ success: true, data: conversations, message: 'getAllConversation' });
    } catch (error) {
      next(error);
    }
  };

  public toggleStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const conversationId = req.body.conversationId;
      const currentStatus = req.body.active;
      const conversations = await this.conversationService.updateConversation({
        where: {
          conversationId,
        },
        data: {
          active: !currentStatus,
        },
      });
      res.status(200).json({ success: true, data: conversations, message: 'getAllConversation' });
    } catch (error) {
      next(error);
    }
  };
}
