import { PrismaClient, Prisma } from '@prisma/client';

class RepositoryService {
  public repository = new PrismaClient().repository;

  public getList = async (args?: Prisma.RepositoryFindManyArgs) => {
    return await this.repository.findMany(args);
  };

  public findUniqueRepository = async (args: Prisma.RepositoryFindUniqueArgs) => {
    return await this.repository.findUnique(args);
  };

  public updateRepository = async (args: Prisma.RepositoryUpdateArgs) => {
    return await this.repository.update(args);
  };
}

export default RepositoryService;
