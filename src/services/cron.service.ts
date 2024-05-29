import { Conversation, Prisma, PrismaClient, Schedule } from '@prisma/client';
import * as cron from 'node-cron';
import MessageService from './message.service';
import { ConversationReference } from 'botbuilder';

class CronService {
  public schedule = new PrismaClient().schedule;
  public messageService = new MessageService();

  /**
   * Method add cron schedule
   */
  public initCron = async () => {
    cron.schedule('* * * * *', async () => {
      await this.handleOneTimeCron();
      await this.handleCronMultipleTime();
    });
  };

  /**
   * Init multiple time execute cron
   */
  private handleCronMultipleTime = async () => {
    const today = new Date();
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

    await Promise.all(
      schedules.map(async schedule => {
        const minutes = (schedule.minutes as number[]) ?? [];
        const hours = (schedule.hours as number[]) ?? [];
        const dayOfMonths = (schedule.dayOfMonths as number[]) ?? [];
        const months = (schedule.months as number[]) ?? [];
        const dayOfWeeks = (schedule.dayOfWeeks as number[]) ?? [];

        if (
          (minutes.length == 0 || minutes.includes(today.getMinutes())) &&
          (hours.length == 0 || hours.includes(today.getHours())) &&
          (dayOfMonths.length == 0 || dayOfMonths.includes(today.getDate())) &&
          (months.length == 0 || months.includes(today.getMonth() + 1)) &&
          (dayOfWeeks.length == 0 || dayOfWeeks.includes(today.getDay()))
        ) {
          const conversationReference = schedule.conversation.conversationReference as Partial<ConversationReference>;
          const content = schedule.content;
          await this.messageService.continueConversation(conversationReference, content, true);
        }
      }),
    );
  };

  /**
   * Handle onetime cron
   */
  private handleOneTimeCron = async () => {
    const today = new Date();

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
        if (today.getTime() - cronDate.getTime() < 60 * 1000 && today.getTime() - cronDate.getTime() > 0) {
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
  };

  /**
   * Method get list schedule
   *
   * @param {Prisma.ScheduleFindManyArgs} args
   * @returns
   */
  public getList = async (args?: Prisma.ScheduleFindManyArgs) => {
    return await this.schedule.findMany(args);
  };

  /**
   * Method create new schedule
   *
   * @param {Prisma.ScheduleCreateArgs} args
   * @returns
   */
  public createNewSchedule = async (args: Prisma.ScheduleCreateArgs) => {
    return await this.schedule.create(args);
  };

  /**
   * Method update schedule
   *
   * @param {Prisma.ScheduleUpdateArgs} args
   * @returns
   */
  public updateSchedule = async (args: Prisma.ScheduleUpdateArgs) => {
    return await this.schedule.update(args);
  };

  /**
   * Method get schedule
   *
   * @param {Prisma.ScheduleFindFirstArgs} args
   * @returns
   */
  public findUniqueSchedule = async (args: Prisma.ScheduleFindFirstArgs) => {
    return await this.schedule.findFirst(args);
  };
}

export default CronService;
