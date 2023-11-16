import { PrismaClient, Prisma } from '@prisma/client';

class CommandsService {
  public command = new PrismaClient().command;

  /**
   * Method get list question
   *
   * @param {Prisma.CommandFindManyArgs} args
   * @returns
   */
  public getList = async (args?: Prisma.CommandFindManyArgs) => {
    return await this.command.findMany(args);
  };

  /**
   * Method update question
   *
   * @param {Prisma.CommandUpdateArgs} args
   * @returns
   */
  public updateQuestion = async (args: Prisma.CommandUpdateArgs) => {
    return await this.command.update(args);
  };

  /**
   * Method create question
   *
   * @param {Prisma.CommandCreateArgs} args
   * @returns
   */
  public createQuestion = async (args: Prisma.CommandCreateArgs) => {
    return await this.command.create(args);
  };

  /**
   * Method get question
   *
   * @param {Prisma.CommandUpdateArgs} args
   * @returns
   */
  public getUniqueCommand = async (args: Prisma.CommandFindUniqueArgs) => {
    return await this.command.findUnique(args);
  };

  /**
   * Method delete question
   *
   * @param {Prisma.CommandDeleteArgs} args
   * @returns
   */
  public deleteCommand = async (args: Prisma.CommandDeleteArgs) => {
    return await this.command.delete(args);
  };
}

export default CommandsService;
