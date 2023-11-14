import { PrismaClient, Prisma } from '@prisma/client';

class ConversationService {
  public conversation = new PrismaClient().conversation;

  /**
   * Method get list conversation
   *
   * @param {Prisma.ConversationFindManyArgs} args
   * @returns
   */
  public getList = async (args?: Prisma.ConversationFindManyArgs) => {
    return await this.conversation.findMany(args);
  };

  /**
   * Method update conversation
   *
   * @param {Prisma.ConversationUpdateArgs} args
   * @returns
   */
  public updateConversation = async (args: Prisma.ConversationUpdateArgs) => {
    await this.conversation.update(args);
    return await this.getList();
  };
}

export default ConversationService;
