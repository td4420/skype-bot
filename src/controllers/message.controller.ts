import { NextFunction, Request, Response } from 'express';
import * as botbuilder from 'botbuilder';
import BitbucketService from '@/services/bitbucket.service';
import { OpenAIService } from '@/services/openAI.service';
import AMQPService from '@/services/amqp.service';
import MessageService from '@/services/message.service';
import { PrismaClient } from '@prisma/client';
import shell from 'shelljs';

export class MessageController {
  public bitbucketService = new BitbucketService();
  public openAIService = new OpenAIService();
  public amqpService = new AMQPService();
  public messageService = new MessageService();
  public branch = new PrismaClient().branch;
  public repository = new PrismaClient().repository;

  private adapter = new botbuilder.BotFrameworkAdapter({
    appId: process.env.APP_ID,
    appPassword: process.env.APP_PASSWORD,
  });

  public testEndpoint = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    res.status(200).json({ success: true, message: '1111' });
  };

  /**
   * Method handle message incoming
   *
   * @param {Request} req
   * @param {Response} res
   * @param {NextFunction} next
   */
  public listenMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      this.adapter.processActivity(req, res, async turnContext => {
        await this.messageService.commandHandle(turnContext);
        res.status(200).json({ success: true, message: 'listenMessage' });
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   *Method handle new push event
   *
   * @param {Request} req
   * @param {Response} res
   * @param {NextFunction} next
   */
  public handleNewPushEvent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const {
        push: { changes },
        repository,
      } = req.body;
      const { old: oldBranch, new: newBranch } = changes[0];
      const repoFullName = repository.full_name;
      if (!oldBranch) {
        const {
          name,
          target: {
            author: {
              user: { nickname },
            },
          },
        } = newBranch;
        this.messageService.handleNewBranch(repoFullName, name, nickname);
      }

      if (!newBranch) {
        await this.branch.deleteMany({
          where: {
            name: oldBranch.name,
            repositoryId: repository.id,
          },
        });
      } else {
        const branchName = newBranch.name;
        const prismaRepository = await this.repository.findUnique({
          where: {
            fullName: repoFullName,
          },
        });
        if (prismaRepository) {
          await this.branch.updateMany({
            where: {
              name: branchName,
              repositoryId: prismaRepository.id,
            },
            data: !oldBranch
              ? {
                  updateAt: new Date(newBranch.target.date),
                }
              : {
                  updateAt: new Date(newBranch.target.date),
                  isUptoDate: false,
                },
          });
        }
      }
      res.status(200).json({ success: true, message: 'handleNewPushEvent' });
    } catch (error) {
      next(error);
    }
  };
}
