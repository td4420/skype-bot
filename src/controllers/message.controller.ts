import { NextFunction, Request, Response } from 'express';
import * as botbuilder from 'botbuilder';
import BitbucketService from '@/services/bitbucket.service';
import { CHECK_BRANCH_UNMERGE } from '@/utils/const';
import { OpenAIService } from '@/services/openAI.service';

export class MessageController {
  public bitbucketService = new BitbucketService();
  public openAIService = new OpenAIService();

  private adapter = new botbuilder.BotFrameworkAdapter({
    appId: process.env.APP_ID,
    appPassword: process.env.APP_PASSWORD,
  });

  public listenMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      this.adapter.processActivity(req, res, async turnContext => {
        const conversationReference = botbuilder.TurnContext.getConversationReference(turnContext.activity);
        console.log(conversationReference);
        const mentions = botbuilder.TurnContext.getMentions(turnContext.activity);
        const mentionsFiltered = mentions.filter((mention): boolean => mention.mentioned.id === conversationReference.bot.id);
        if (!mentionsFiltered.length) {
          return;
        }

        turnContext.activity.channelData.text = turnContext.activity.channelData.text.replace(mentionsFiltered[0].text, '').trim();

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
              // const message = await this.openAIService.chatWithAI(turnContext.activity.text);
              const message = turnContext.activity.channelData.text;
              await turnContext.sendActivity(message);
              break;
          }
        }
      });
    } catch (error) {
      next(error);
    }
  };

  public continueConversation = async (message: string) => {
    const conversationReference: any = {
      activityId: '1699255302413',
      user: {
        id: '29:1ac_BpGEpoC-z0c2NoshQTnYN9EzjjuHyG2wxsfA4vWtmBycE_JOlWoG0-U2I-wIJ',
        name: 'Trọng Đạo',
      },
      bot: { id: '28:8090c97b-7191-4768-a4db-42800afd35fd', name: 'Xuxi' },
      conversation: {
        isGroup: true,
        id: '19:28f574bf16984295bd8dc333120e3c03@thread.skype',
      },
      channelId: 'skype',
      locale: 'en-US',
      serviceUrl: 'https://smba.trafficmanager.net/apis/',
    };

    if (conversationReference) {
      const continuationTurnContext = new botbuilder.TurnContext(this.adapter, conversationReference);
      await continuationTurnContext.sendActivity(message);
    }
  };

  public testEndpoint = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // this.continueConversation('<at id="*">all</at> eee');
      const data = await this.bitbucketService.getListPR('daobt-test');
      res.status(200).json({ success: true, data, message: 'findOne' });
    } catch (error) {
      next(error);
    }
  };

  public handleNewPushEvent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const {
      push: { changes },
      repository,
    } = req.body;
    const { old: oldBranch, new: newBranch } = changes[0];
    if (!oldBranch) {
      const {
        name,
        target: {
          author: {
            user: { nickname },
          },
        },
      } = newBranch;
      const data = await this.bitbucketService.getListPR(name);
      res.status(200).json({ success: true, data, message: 'handleNewPushEvent' });
    }
    res.status(200).json({ success: true, message: 'handleNewPushEvent' });
  };
}
