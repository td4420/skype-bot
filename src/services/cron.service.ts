import { Conversation, Prisma, PrismaClient, Schedule } from '@prisma/client';
import * as cron from 'node-cron';
import { arrayToString, stringToArray } from 'cron-converter';
import MessageService from './message.service';

class CronService {
  public schedule = new PrismaClient().schedule;
  public messageService = new MessageService();

  private getDefaultMinutes = () => {
    return Array.from({ length: 60 }, (_, index) => index);
  };

  private getDefaultHours = () => {
    return Array.from({ length: 24 }, (_, index) => index);
  };

  private getDefaultDayOfMonths = () => {
    return Array.from({ length: 31 }, (_, index) => index + 1);
  };

  private getDefaultMonths = () => {
    return Array.from({ length: 12 }, (_, index) => index + 1);
  };

  private getDefaultDayOfWeeks = () => {
    return Array.from({ length: 7 }, (_, index) => index);
  };

  public initCron = async () => {
    const schedules = (await this.getList({
      where: {
        isActive: true,
        conversation: {
          active: true,
        },
      },
      include: {
        conversation: true,
      },
    })) as (Schedule & { conversation: Conversation })[];
    schedules.map(schedule => {
      if (schedule.isRunOneTime) {
        cron.schedule('* * * * *', () => {
          console.log('running every minute 1, 2, 4 and 5');
        });
      } else {
        const minutes = (schedule.minutes as number[]) ?? this.getDefaultMinutes();
        const hours = (schedule.hours as number[]) ?? this.getDefaultHours();
        const dayOfMonths = (schedule.dayOfMonths as number[]) ?? this.getDefaultDayOfMonths();
        const months = (schedule.months as number[]) ?? this.getDefaultMonths();
        const dayOfWeeks = (schedule.dayOfWeeks as number[]) ?? this.getDefaultDayOfWeeks();
        const cronSchedule = arrayToString([minutes, hours, dayOfMonths, months, dayOfWeeks]);

        const conversationReference: any = schedule.conversation.conversationReference;
        const content = schedule.content;
        cron.schedule(cronSchedule, () => {
          this.messageService.continueConversation(conversationReference, content);
        });
      }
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
