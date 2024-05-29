import { NextFunction, Request, Response } from 'express';
import * as botbuilder from 'botbuilder';
import BitbucketService from '@/services/bitbucket.service';
import { OpenAIService } from '@/services/openAI.service';
import AMQPService from '@/services/amqp.service';
import MessageService from '@/services/message.service';
import { PrismaClient } from '@prisma/client';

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
    const count = await this.branch.count();
    // const conversationReference: any = {
    //   bot: { id: '28:8090c97b-7191-4768-a4db-42800afd35fd', name: 'KDTD' },
    //   user: { id: '29:1ac_BpGEpoC-z0c2NoshQTnYN9EzjjuHyG2wxsfA4vWtmBycE_JOlWoG0-U2I-wIJ', name: 'Trọng Đạo' },
    //   locale: 'en-US',
    //   channelId: 'skype',
    //   activityId: '1700724429838',
    //   serviceUrl: 'https://smba.trafficmanager.net/apis/',
    //   conversation: { id: '19:38a3d878db0e4123a0c580c2783751b8@thread.skype', isGroup: true },
    // };

    // const message =
    //   '<URIObject uri="https://api.asm.skype.com/v1/objects/0-ea-d5-e55b12bc5460228ea357205167c396ae" url_thumbnail="https://api.asm.skype.com/v1/objects/0-ea-d5-e55b12bc5460228ea357205167c396ae/views/audio" type="Audio.1" doc_id="0-ea-d5-e55b12bc5460228ea357205167c396ae">To hear this audio file, go to: <a href="https://login.skype.com/login/sso?go=webclient.xmm&amp;docid=0-ea-d5-e55b12bc5460228ea357205167c396ae">https://login.skype.com/login/sso?go=webclient.xmm&amp;docid=0-ea-d5-e55b12bc5460228ea357205167c396ae</a><OriginalName v="phet.mp3"></OriginalName><FileSize v="98541"></FileSize></URIObject>';

    // const message = `Chịu luôn (clownface)`;
    // await this.messageService.continueConversation(conversationReference, message);
    res.status(200).json({ success: true, message: count });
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
      console.log(JSON.stringify(req.body[0]));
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
