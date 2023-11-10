import CronService from '@/services/cron.service';
import { NextFunction, Request, Response } from 'express';

class CronController {
  public cronService = new CronService();

  public getList = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schedules = await this.cronService.getList({
        include: {
          conversation: true,
        },
      });
      res.status(200).json({ success: true, data: schedules, message: 'getAllCronSchedule' });
    } catch (error) {
      next(error);
    }
  };

  public createNewSchedule = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const scheduleData = req.body.data;
      const schedules = await this.cronService.createNewSchedule({
        data: {
          ...scheduleData,
        },
      });
      res.status(200).json({ success: true, data: schedules, message: 'createSchedule' });
    } catch (error) {
      next(error);
    }
  };

  public updateNewSchedule = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const scheduleId = Number(req.body.id);
      const scheduleData = req.body.data;
      const schedules = await this.cronService.updateSchedule({
        where: {
          id: scheduleId,
        },
        data: {
          ...scheduleData,
        },
      });
      res.status(200).json({ success: true, data: schedules, message: 'createSchedule' });
    } catch (error) {
      next(error);
    }
  };

  public getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const schedule = await this.cronService.findUniqueSchedule({
        where: {
          id: id,
        },
      });
      res.status(200).json({ success: true, data: schedule, message: 'createSchedule' });
    } catch (error) {
      next(error);
    }
  };
}

export default CronController;
