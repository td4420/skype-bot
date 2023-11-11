import { PrismaClient, Prisma } from '@prisma/client';

class RepositoryService {
  public repository = new PrismaClient().repository;

  public getList = async (args?: Prisma.RepositoryFindManyArgs) => {
    return await this.repository.findMany(args);
  };
}

export default RepositoryService;
