import CommandsService from '@/services/commands.service';
import { NextFunction, Request, Response } from 'express';

export class CommandController {
  public commandService = new CommandsService();

  /**
   * Method get list command
   *
   * @param {Request} req
   * @param {Response} res
   * @param {NextFunction} next
   */
  public getList = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const commands = await this.commandService.getList();
      res.status(200).json({ success: true, data: commands, message: 'getAllCommand' });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Method get command
   *
   * @param {Request} req
   * @param {Response} res
   * @param {NextFunction} next
   */
  public getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const commandId = Number(req.params.id);
      const command = await this.commandService.getUniqueCommand({
        where: {
          id: commandId,
        },
      });
      res.status(200).json({ success: true, data: command, message: 'getCommandById' });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Method update command
   *
   * @param {Request} req
   * @param {Response} res
   * @param {NextFunction} next
   */
  public updateCommand = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: commandId, ...commandData } = req.body.data;
      const command = await this.commandService.updateQuestion({
        where: {
          id: commandId,
        },
        data: {
          ...commandData,
        },
      });
      res.status(200).json({ success: true, data: command, message: 'updateCommand' });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Method create command
   *
   * @param {Request} req
   * @param {Response} res
   * @param {NextFunction} next
   */
  public createCommand = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const commandData = req.body.data;
      const command = await this.commandService.createQuestion({
        data: {
          ...commandData,
        },
      });
      res.status(200).json({ success: true, data: command, message: 'createCommand' });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Method delete command
   *
   * @param {Request} req
   * @param {Response} res
   * @param {NextFunction} next
   */
  public deleteCommand = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const commandId = req.body.id;
      await this.commandService.deleteCommand({
        where: {
          id: commandId,
        },
      });
      res.status(200).json({ success: true, message: 'deleteCommand' });
    } catch (error) {
      next(error);
    }
  };
}
