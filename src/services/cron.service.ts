import { Conversation, Prisma, PrismaClient, Schedule } from '@prisma/client';
import * as cron from 'node-cron';
import { arrayToString } from 'cron-converter';
import MessageService from './message.service';
import { ConversationReference } from 'botbuilder';
import { getDefaultDayOfMonths, getDefaultDayOfWeeks, getDefaultHours, getDefaultMinutes, getDefaultMonths } from '@/utils/functions';

class CronService {
  public schedule = new PrismaClient().schedule;
  public messageService = new MessageService();

  public initCron = async () => {
    const schedules = (await this.getList({
      where: {
        isActive: true,
        isRunOneTime: false,
        conversation: {
          active: true,
        },
      },
      include: {
        conversation: true,
      },
    })) as (Schedule & { conversation: Conversation })[];

    /**
     * Init multiple time execute cron
     */
    schedules.map(schedule => {
      const minutes = (schedule.minutes as number[]) ?? getDefaultMinutes();
      const hours = (schedule.hours as number[]) ?? getDefaultHours();
      const dayOfMonths = (schedule.dayOfMonths as number[]) ?? getDefaultDayOfMonths();
      const months = (schedule.months as number[]) ?? getDefaultMonths();
      const dayOfWeeks = (schedule.dayOfWeeks as number[]) ?? getDefaultDayOfWeeks();
      const cronSchedule = arrayToString([minutes, hours, dayOfMonths, months, dayOfWeeks]);

      const conversationReference = schedule.conversation.conversationReference as Partial<ConversationReference>;
      const content = schedule.content;
      cron.schedule(cronSchedule, async () => {
        await this.messageService.continueConversation(conversationReference, content, true);
      });
    });

    /**
     * Handle onetime cron
     */
    cron.schedule('* * * * *', async () => {
      const currentTime = new Date().getTime();
      const listRunOneTime = (await this.getList({
        where: {
          isActive: true,
          isRunOneTime: true,
          conversation: {
            active: true,
          },
        },
        include: {
          conversation: true,
        },
      })) as (Schedule & { conversation: Conversation })[];

      await Promise.all(
        listRunOneTime.map(async cron => {
          const cronDate = new Date(cron.oneTimeDate);
          if (Math.abs(currentTime - cronDate.getTime()) < 60 * 1000) {
            const conversationReference = cron.conversation.conversationReference as Partial<ConversationReference>;
            const content = cron.content;
            await this.messageService.continueConversation(conversationReference, content, true);
            await this.updateSchedule({
              where: {
                id: cron.id,
              },
              data: {
                isActive: false,
              },
            });
          }
        }),
      );
    });
  };

  public getList = async (args?: Prisma.ScheduleFindManyArgs) => {
    return await this.schedule.findMany(args);
  };

  public createNewSchedule = async (args: Prisma.ScheduleCreateArgs) => {
    return await this.schedule.create(args);
  };

  public updateSchedule = async (args: Prisma.ScheduleUpdateArgs) => {
    return await this.schedule.update(args);
  };

  public findUniqueSchedule = async (args: Prisma.ScheduleFindFirstArgs) => {
    return await this.schedule.findFirst(args);
  };
}

export default CronService;
