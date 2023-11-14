import { PrismaClient, Prisma } from '@prisma/client';

class RepositoryService {
  public repository = new PrismaClient().repository;

  /**
   * Method get list repository
   *
   * @param {Prisma.RepositoryFindManyArgs} args
   * @returns
   */
  public getList = async (args?: Prisma.RepositoryFindManyArgs) => {
    return await this.repository.findMany(args);
  };

  /**
   * Method find repository
   *
   * @param {Prisma.RepositoryFindUniqueArgs} args
   * @returns
   */
  public findUniqueRepository = async (args: Prisma.RepositoryFindUniqueArgs) => {
    return await this.repository.findUnique(args);
  };

  /**
   * Method update repository
   *
   * @param {Prisma.RepositoryUpdateArgs} args
   * @returns
   */
  public updateRepository = async (args: Prisma.RepositoryUpdateArgs) => {
    return await this.repository.update(args);
  };
}

export default RepositoryService;
