import { PrismaClient, Prisma } from '@prisma/client';

class ConversationService {
  public conversation = new PrismaClient().conversation;

  public getList = async (args?: Prisma.ConversationFindManyArgs) => {
    return await this.conversation.findMany(args);
  };

  public updateConversation = async (args?: Prisma.ConversationUpdateArgs) => {
    await this.conversation.update(args);
    return await this.getList();
  };
}

export default ConversationService;
