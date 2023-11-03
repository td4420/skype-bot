import { NextFunction, Request, Response } from 'express';
import * as botbuilder from 'botbuilder';
import BitbucketService from '@/services/bitbucket.service';
import { CHECK_BRANCH_UNMERGE } from '@/utils/const';

export class MessageController {
  public bitbucketService = new BitbucketService();
  private adapter = new botbuilder.BotFrameworkAdapter({
    appId: process.env.APP_ID,
    appPassword: process.env.APP_PASSWORD,
  });

  public listenMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      this.adapter.processActivity(req, res, async turnContext => {
        if (turnContext.activity.type === 'message') {
          const utterance = turnContext.activity.text.split(' ');
          const [command, ...args] = utterance;
          switch (command) {
            case CHECK_BRANCH_UNMERGE:
              let maxDay = 0;
              let countParamMaxDay = 0;
              args.map(item => {
                const argsData = item.split('=');
                if (argsData[0] == '--max-day') {
                  countParamMaxDay++;
                  if (!isNaN(Number(argsData[1]))) {
                    maxDay = Number(argsData[1]);
                  }
                }
              });
              if (countParamMaxDay != 1) {
                await turnContext.sendActivity(`Invalid param`);
              } else {
                await turnContext.sendActivity(`Checking list branch unmerge . . .`);
                const branches = await this.bitbucketService.getAllBranchesInvalid(0);
                let message = 'List branch unmerge: \n';
                branches.map(item => {
                  message = `${message} ${item.name}  - ${item.links.self} \n`;
                });
                await turnContext.sendActivity(message);
              }
              break;
            default:
              await turnContext.sendActivity(`khum hiểu`);
              break;
          }
        }
      });
    } catch (error) {
      next(error);
    }
  };

  public testEndpoint = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const test = await this.bitbucketService.getAllBranches(0);
      res.status(200).json({ success: true, data: test, message: 'findOne' });
    } catch (error) {
      next(error);
    }
  };
}
