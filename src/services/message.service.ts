import { commands } from '@/data/data';
import {
  ADD_APP_PASS_REGEX,
  ADVISE_REGISTER_MESSAGE,
  CHAT_WITH_AI_QUEUE,
  CHECK_BRANCH_INVALID_QUEUE,
  COMMAND_CHECK_BRANCH_INVALID,
  COMMAND_CHECK_UP_TO_DATE,
  COMMAND_FAQ,
  COMMAND_GET_PR,
  COMMAND_LIST,
  COMMAND_LIST_ADMIN,
  COMMAND_MIGRATE_BRANCH,
  COMMAND_MUTE,
  COMMAND_REGISTER_BOT,
  COMMAND_REGISTER_REPO,
  COMMAND_REMOVE_ADMIN,
  COMMAND_SET_ADMIN,
  COMMAND_SHOW_ADMIN_URL,
  COMMAND_UNMUTE,
  DEFAULT_MESSAGE,
  DEFAULT_MESSAGE_ERROR,
  DEPLOY_CLOUD_COMMAND,
  DEPLOY_QUEUE,
  DO_NOT_TALK,
  DROP_MIC,
  HTML_TAG_REGEX,
  ICON_CLOWN_FACE,
  PREFIX_COMMAND_REGISTER_BOT,
  PREFIX_COMMAND_REGISTER_REPO,
  REGISTER_REPOSITORY_QUEUE,
  REPO_URL_REGEX,
  SET_CLOUD_REPO,
} from '@/utils/const';
import { Conversation, PrismaClient } from '@prisma/client';
import { BotFrameworkAdapter, ConversationReference, MessageFactory, TurnContext } from 'botbuilder';
import AMQPService from './amqp.service';
import BitbucketService from './bitbucket.service';
import { getBoldMessage } from '@/utils/function';
import { AdminData } from '@/utils/type';
import { logger } from '@/utils/logger';
import shell from 'shelljs';

class MessageService {
  private adapter = new BotFrameworkAdapter({
    appId: process.env.APP_ID,
    appPassword: process.env.APP_PASSWORD,
  });

  public bitbucketService = new BitbucketService();
  public amqpService = new AMQPService();
  public conversation = new PrismaClient().conversation;
  public repository = new PrismaClient().repository;
  public branch = new PrismaClient().branch;
  public command = new PrismaClient().command;

  /**
   * Handle message input
   *
   * @param {TurnContext} turnContext
   * @returns
   */
  public handleMessage(turnContext: TurnContext): string {
    const conversationReference = TurnContext.getConversationReference(turnContext.activity);
    const mentions = TurnContext.getMentions(turnContext.activity);
    const mentionsFiltered = mentions.filter((mention): boolean => mention.mentioned.id === conversationReference.bot.id);
    if (!mentionsFiltered.length && conversationReference.conversation.isGroup) {
      return '';
    }

    //Remove mention
    mentions.map(mention => {
      turnContext.activity.channelData.text = turnContext.activity.channelData.text.replace(mention.text, '').trim();
    });

    return turnContext.activity.channelData.text.trim();
  }

  /**
   * Method check if sender has permission
   *
   * @param {TurnContext} turnContext
   * @param {Conversation} conversation
   * @returns
   */
  private async isHavePermission(turnContext: TurnContext, conversation?: Conversation) {
    const senderId = turnContext.activity.from.id;
    if (senderId == process.env.ROOT_ADMIN_ID) {
      return true;
    }

    if (!conversation) {
      return false;
    }

    const listAdmin = (conversation.admin as AdminData[]).map(item => item.id);
    return [process.env.ROOT_ADMIN_ID, ...listAdmin].includes(senderId);
  }

  /**
   * Check if command need permission
   *
   * @param {string} commandString
   * @returns
   */
  private async isNeedPermission(commandString: string) {
    const command = commands.find(item => item.command == commandString);
    return command ? command.protected : false;
  }

  /**
   * Detect command
   *
   * @param {TurnContext} turnContext
   */
  public async commandHandle(turnContext: TurnContext) {
    if (turnContext.activity.type === 'message') {
      const message = this.handleMessage(turnContext);
      const conversationReference = TurnContext.getConversationReference(turnContext.activity);
      const conversationId = conversationReference.conversation.id;
      const conversation = (await this.conversation.findUnique({
        where: {
          conversationId: conversationId,
        },
        select: {
          active: true,
          admin: true,
        },
      })) as Conversation;

      const haveAccess = await this.isHavePermission(turnContext, conversation);

      if (conversation && !conversation.active) {
        if (message == COMMAND_UNMUTE) {
          await this.unmuteBot(turnContext, haveAccess);
          return;
        }
        await turnContext.sendActivity(DO_NOT_TALK);
        return;
      }

      const isMuteCommand = await this.muteBot(turnContext, haveAccess);
      if (isMuteCommand) {
        return;
      }
      const utterance = message.split(' ');
      const [command, ...args] = utterance;

      const isNeedPermission = await this.isNeedPermission(command);

      if (isNeedPermission && !haveAccess) {
        await turnContext.sendActivity(ICON_CLOWN_FACE);
        return;
      }

      const isFAQ = await this.handleFAQs(turnContext);

      if (isFAQ) {
        return;
      }

      switch (command) {
        case COMMAND_LIST:
          await this.showListCommand(turnContext, args);
          break;
        case COMMAND_FAQ:
          await this.showListFAQs(turnContext);
          break;
        case COMMAND_SET_ADMIN:
          await this.addAdmin(turnContext);
          break;

        case DEPLOY_CLOUD_COMMAND:
          await this.deployCloud(turnContext, args);
          break;
        case COMMAND_REMOVE_ADMIN:
          await this.removeAdmin(turnContext);
          break;
        case COMMAND_LIST_ADMIN:
          await this.showListAdmin(turnContext);
          break;
        case COMMAND_SHOW_ADMIN_URL:
          await this.getAdminUrl(turnContext);
          break;
        case COMMAND_REGISTER_BOT:
          await this.registerConversation(turnContext);
          break;
        case COMMAND_REGISTER_REPO:
          await this.registerRepository(turnContext);
          break;
        case COMMAND_MIGRATE_BRANCH:
          await this.migrateBranch(turnContext);
          break;
        case COMMAND_CHECK_BRANCH_INVALID:
          await this.checkListInvalidBranch(turnContext, args);
          break;
        case COMMAND_GET_PR:
          await this.getAllPR(turnContext, args);
          break;
        case COMMAND_CHECK_UP_TO_DATE:
          await this.checkUpToDate(turnContext, args);
          break;
        default:
          if (message) {
            const conversationReference = TurnContext.getConversationReference(turnContext.activity);
            await this.sendTyping(conversationReference);
            const queueData = { queueName: CHAT_WITH_AI_QUEUE, data: { conversationReference, message } };
            await this.amqpService.handleQueue(queueData);
          }
          break;
      }
    }
  }

  private async checkUpToDate(turnContext: TurnContext, args: string[]) {
    const conversationReference = TurnContext.getConversationReference(turnContext.activity);
    const conversation = await this.conversation.findUnique({
      where: {
        conversationId: conversationReference.conversation.id,
      },
      include: {
        repository: true,
      },
    });

    if (args.length !== 2) {
      await turnContext.sendActivity(DEFAULT_MESSAGE_ERROR);

      return;
    }

    const [sourceBranch, destinationBranch] = args;

    if (!conversation.repositoryId) {
      await turnContext.sendActivity('No repository was found');

      return;
    }

    const {
      repository: { fullName, accessToken },
    } = conversation;

    const commitNotUptoDates = await this.bitbucketService.getListNotUptoDate(fullName, destinationBranch, sourceBranch, accessToken);
    if (!commitNotUptoDates.length) {
      await turnContext.sendActivity(`Branch ${sourceBranch} is up to date with ${destinationBranch}`);

      return;
    }
    const baseMessage = getBoldMessage(`Branch ${sourceBranch} is not up to date with ${destinationBranch}\n`);

    const message = commitNotUptoDates.reduce((currentMessage, commit) => {
      const commitLink = `Commit: [${commit.message}](${commit.links.html.href})`;

      return `${currentMessage} ${commitLink}`;
    }, baseMessage);

    await turnContext.sendActivity(message);
  }

  /**
   * Method show list faqs
   *
   * @param {TurnContext} turnContext
   * @returns
   */
  private async showListFAQs(turnContext: TurnContext) {
    const message = this.handleMessage(turnContext);
    if (message == COMMAND_FAQ) {
      const faqs = (await this.command.findMany()) ?? [];

      const responseMessage = faqs.reduce((response, faq) => {
        return `${response} ${getBoldMessage(faq.command)}\n`;
      }, getBoldMessage('List FAQs: \n'));

      await turnContext.sendActivity(responseMessage);

      return;
    }

    await turnContext.sendActivity(DEFAULT_MESSAGE);
  }

  /**
   * Method show list admin of conversation
   *
   * @param {TurnContext} turnContext
   * @returns
   */
  private async showListAdmin(turnContext: TurnContext) {
    const message = this.handleMessage(turnContext);
    if (message == COMMAND_LIST_ADMIN) {
      const conversationReference = TurnContext.getConversationReference(turnContext.activity);
      const conversation = await this.conversation.findUnique({
        where: {
          conversationId: conversationReference.conversation.id,
        },
      });

      if (!conversation) {
        await turnContext.sendActivity(ADVISE_REGISTER_MESSAGE);
        return;
      }

      const admins = conversation.admin as AdminData[];
      if (!admins.length) {
        await turnContext.sendActivity(getBoldMessage('No admin found'));
        return;
      }
      const messageResponse = admins.reduce((currentMessage, admin) => {
        return `${currentMessage} "${admin.name}" `;
      }, `${getBoldMessage('List admin of conversation: ')}`);

      await turnContext.sendActivity(messageResponse);

      return;
    }

    await turnContext.sendActivity(DEFAULT_MESSAGE);
  }

  private async execAsync(command: string) {
    return new Promise(function(resolve, reject) {
      // Execute the command, reject if we exit non-zero (i.e. error)
      shell.exec(command, function(code, stdout, stderr) {
        if (code != 0) return reject(new Error(stderr));
        return resolve(stdout);
      });
    });
  }

  private async deployCloud(turnContext: TurnContext, args: string[]) {
    const conversationReference = TurnContext.getConversationReference(turnContext.activity);
    const [sourceBranch, destinationBranch] = args;
    const { id: messageId } = await turnContext.sendActivity(`${getBoldMessage('Processing deploy branch . . .')}`);
    const queueData = { queueName: DEPLOY_QUEUE, data: { sourceBranch, destinationBranch, conversationReference, messageId } };
    await this.amqpService.handleQueue(queueData);
  }

  public async handleDeployCloud(sourceBranch: string, destinationBranch: string, conversationReference: Partial<ConversationReference>, messageId: string) {
    const conversation = await this.conversation.findUnique({
      where: {
        conversationId: conversationReference.conversation.id,
      },
      include: {
        repository: true,
      },
    });

    if (conversation) {
      const { fullName, accessToken } = conversation.repository;
      const { conflict, upToDate } = await this.bitbucketService.checkConflict(fullName, sourceBranch, destinationBranch, accessToken);
      if (conflict) {
        const message = `Branch ${sourceBranch} is conflict with branch ${destinationBranch}`;
        await this.continueConversation(conversationReference, message, false, messageId);
        return ;
      }

      if (!upToDate) {
        const {success, data: prData} = await this.bitbucketService.createPR(fullName, sourceBranch, destinationBranch, accessToken);
        if (!success) {
          const message = `Can not create pull request from ${sourceBranch} into ${destinationBranch}`;
          await this.continueConversation(conversationReference, message, false, messageId);
          return ;
        }

        const prId = prData.id;
        const { success: isMergeSuccess } = await this.bitbucketService.mergePR(fullName, prId, accessToken);
        if (!isMergeSuccess) {
          const message = `Can not merge branch ${destinationBranch} into ${sourceBranch} \n PR: ${prData.links.html.href}`;
          await this.continueConversation(conversationReference, message, false, messageId);

          return ;
        }
      }


      const appPassword = process.env.BITBUCKET_APP_PASSWORD || '';
      const username = process.env.BITBUCKET_USER_NAME || '';

      const [workspace, repository] = fullName.split('/');
      const params = `${username} ${appPassword} ${workspace} ${repository} ${messageId} ${conversation.cloudRepositoryUrl} ${destinationBranch}`;
      const command = `src/bash/git-clone.sh ${params}`;
      const result = shell.exec(command);

      const message = `Deploy ${sourceBranch} into ${destinationBranch} success`;
      await this.continueConversation(conversationReference, message, false, messageId);

      return ;
    }
  }
  /**
   * Method add new admin
   *
   * @param {TurnContext} turnContext
   */
  private async addAdmin(turnContext: TurnContext) {
    const mentions: AdminData[] = TurnContext.getMentions(turnContext.activity).map(item => {
      return {
        id: item.mentioned.id,
        name: item.text.replace(HTML_TAG_REGEX, ''),
      };
    });

    const conversationReference = TurnContext.getConversationReference(turnContext.activity);
    const conversation = await this.conversation.findUnique({
      where: {
        conversationId: conversationReference.conversation.id,
      },
    });

    if (conversation) {
      const admin = conversation.admin as AdminData[];

      const newAdmin = mentions.reduce((admins, mention) => {
        if (!admins.includes(mention)) {
          return [...admin, mention];
        }

        return [...admin];
      }, admin);

      await this.conversation.update({
        where: {
          conversationId: conversationReference.conversation.id,
        },
        data: {
          admin: [...newAdmin],
        },
      });

      await turnContext.sendActivity('Add admin success');
    } else {
      await turnContext.sendActivity(ICON_CLOWN_FACE);
    }
  }

  /**
   * Method remove admin
   *
   * @param {TurnContext} turnContext
   */
  private async removeAdmin(turnContext: TurnContext) {
    const mentions: AdminData[] = TurnContext.getMentions(turnContext.activity).map(item => {
      return {
        id: item.mentioned.id,
        name: item.text.replace(HTML_TAG_REGEX, ''),
      };
    });

    const conversationReference = TurnContext.getConversationReference(turnContext.activity);
    const conversation = await this.conversation.findUnique({
      where: {
        conversationId: conversationReference.conversation.id,
      },
    });

    if (conversation) {
      const admin = conversation.admin as AdminData[];

      const listAdminToRemove = mentions.reduce((admins, mention) => {
        if (!admins.includes(mention)) {
          return [...admin, mention];
        }

        return [...admin];
      }, admin);

      const newAdmin = admin.filter(item => !listAdminToRemove.includes(item));

      await this.conversation.update({
        where: {
          conversationId: conversationReference.conversation.id,
        },
        data: {
          admin: [...newAdmin],
        },
      });

      await turnContext.sendActivity('Remove admin success');
    } else {
      await turnContext.sendActivity(ADVISE_REGISTER_MESSAGE);
    }
  }

  /**
   * Method get admin url
   *
   * @param {TurnContext }turnContext
   */
  private async getAdminUrl(turnContext: TurnContext) {
    const message = this.handleMessage(turnContext);
    if (message == COMMAND_SHOW_ADMIN_URL) {
      await turnContext.sendActivity(process.env.ADMIN_URL ?? ICON_CLOWN_FACE);
    } else {
      await turnContext.sendActivity(DEFAULT_MESSAGE);
    }
  }

  /**
   * Method mute bot
   *
   * @param {TurnContext} turnContext
   * @returns
   */
  private async muteBot(turnContext: TurnContext, haveAccess: boolean): Promise<boolean> {
    const message = this.handleMessage(turnContext);

    if (message == COMMAND_MUTE) {
      if (!haveAccess) {
        await turnContext.sendActivity(ICON_CLOWN_FACE);
        return true;
      }
      const conversationReference = TurnContext.getConversationReference(turnContext.activity);
      const conversationId = conversationReference.conversation.id;
      const conversation = await this.conversation.findUnique({
        where: {
          conversationId,
        },
      });

      if (!conversation) {
        await turnContext.sendActivity(ADVISE_REGISTER_MESSAGE);
        return true;
      }

      await this.conversation.update({
        where: {
          conversationId,
        },
        data: {
          active: false,
        },
      });

      await turnContext.sendActivity(DROP_MIC);

      return true;
    }

    return false;
  }

  /**
   * Method unmute bot
   *
   * @param {TurnContext} turnContext
   * @returns
   */
  private async unmuteBot(turnContext: TurnContext, haveAccess: boolean): Promise<void> {
    if (!haveAccess) {
      await turnContext.sendActivity(ICON_CLOWN_FACE);
      return;
    }

    const conversationReference = TurnContext.getConversationReference(turnContext.activity);
    const conversationId = conversationReference.conversation.id;
    const conversation = await this.conversation.findUnique({
      where: {
        conversationId,
      },
    });

    if (!conversation) {
      await turnContext.sendActivity(ADVISE_REGISTER_MESSAGE);
      return;
    }

    await this.conversation.update({
      where: {
        conversationId,
      },
      data: {
        active: true,
      },
    });

    await turnContext.sendActivity(ICON_CLOWN_FACE);

    return;
  }

  /**
   * Method show list commands
   *
   * @param {TurnContext} turnContext
   * @param {string[]} args
   * @returns {void}
   */
  private async showListCommand(turnContext: TurnContext, args: string[]): Promise<void> {
    if (args.length) {
      await turnContext.sendActivity(DEFAULT_MESSAGE);

      return;
    }

    const message = commands.reduce((messageToSend, command) => {
      const { description, exampleCommand } = command;
      return `${messageToSend} ${getBoldMessage(description)}: ${exampleCommand} \n`;
    }, `${getBoldMessage('List commands')} \n`);

    await turnContext.sendActivity(message);
  }

  /**
   * Method get all pull request
   *
   * @param {TurnContext} turnContext
   * @param {string[]} args
   * @returns {void}
   */
  private async getAllPR(turnContext: TurnContext, args: string[]): Promise<void> {
    const conversationReference = TurnContext.getConversationReference(turnContext.activity);
    if (args.length != 2) {
      await turnContext.sendActivity(DEFAULT_MESSAGE);
      return;
    }
    const conversation = await this.conversation.findUnique({
      where: {
        conversationId: conversationReference.conversation.id,
      },
      include: {
        repository: true,
      },
    });
    if (conversation) {
      const [sourceBranch, destinationBranch] = args;
      const listPRs = await this.bitbucketService.getListPR(
        conversation.repository.fullName,
        sourceBranch,
        destinationBranch,
        conversation.repository.accessToken,
      );

      if (listPRs.length) {
        const message = listPRs.reduce((currentMessage, prLink) => {
          return `${currentMessage} ${prLink} \n`;
        }, `${getBoldMessage(`List PR merge branch ${sourceBranch} into ${destinationBranch}: \n`)}`);

        await this.continueConversation(conversationReference, message);
      } else {
        await this.continueConversation(conversationReference, 'No PR found.');
      }
    }
  }

  /**
   * Register new conversation
   *
   * @param {TurnContext} turnContext
   */
  private async registerRepository(turnContext: TurnContext) {
    const conversationReference = TurnContext.getConversationReference(turnContext.activity);
    const isGroup = conversationReference.conversation.isGroup ?? false;
    if (!isGroup) {
      await turnContext.sendActivity('Feature support group only');
      return;
    }

    //Remove html tag
    const message = this.handleMessage(turnContext).replace(HTML_TAG_REGEX, '');

    const utteranceRepo = message.split(PREFIX_COMMAND_REGISTER_REPO);
    const utteranceCloud = message.split(SET_CLOUD_REPO);
    if (utteranceRepo.length == 2) {
      const repoUrl = utteranceRepo[1];
      const repoFullName = repoUrl.match(REPO_URL_REGEX) ? repoUrl.match(REPO_URL_REGEX)[1] : '';
      if (repoFullName) {
        await turnContext.sendActivity('Processing setup repository');
        const queueData = { queueName: REGISTER_REPOSITORY_QUEUE, data: { conversationReference, repoFullName } };
        await this.amqpService.handleQueue(queueData);
      }
    } else if (utteranceCloud.length == 2) {
      const repoUrl = utteranceCloud[1];
      const replacement = `$1$2:${process.env.BITBUCKET_APP_PASSWORD}`;

      // Perform the replacement
      const cloudRepoUrl = repoUrl.replace(ADD_APP_PASS_REGEX, replacement);
      await this.conversation.update({
        where: {
          conversationId: conversationReference.conversation.id
        },
        data: {
          cloudRepositoryUrl: cloudRepoUrl
        }
      })

      await turnContext.sendActivity('Set cloud repository success');

    } else {
      await turnContext.sendActivity(DEFAULT_MESSAGE);
    }
  }

  /**
   * Method handle register repository
   *
   * @param {Partial<ConversationReference>} conversationReference
   * @param {string} fullName
   */
  public async handleRegisterRepositoryQueue(conversationReference: Partial<ConversationReference>, fullName: string) {
    const isExisted = await this.repository.findFirst({
      where: {
        fullName,
      },
      include: {
        conversations: true,
      },
    });

    if (!isExisted) {
      await this.repository.create({
        data: {
          fullName,
          conversations: {
            connect: {
              conversationId: conversationReference.conversation.id,
            },
          },
        },
      });
    } else {
      const conversations = isExisted.conversations;
      const isConversationRegistered = conversations.find(item => item.conversationId == conversationReference.conversation.id);
      if (!isConversationRegistered) {
        await this.conversation.update({
          where: {
            conversationId: conversationReference.conversation.id,
          },
          data: {
            repositoryId: isExisted.id,
          },
        });
      }
    }

    await this.continueConversation(conversationReference, 'Register repository success');
  }

  /**
   * Method migrate branch
   *
   * @param {TurnContext} turnContext
   * @returns
   */
  public async migrateBranch(turnContext: TurnContext) {
    const message = this.handleMessage(turnContext);
    if (message != COMMAND_MIGRATE_BRANCH) {
      await turnContext.sendActivity(DEFAULT_MESSAGE);
      return;
    }

    const conversationReference = TurnContext.getConversationReference(turnContext.activity);
    const conversationId = conversationReference.conversation.id;

    const conversation = await this.conversation.findUnique({
      where: {
        conversationId,
      },
      include: {
        repository: true,
      },
    });

    if (!conversation) {
      await turnContext.sendActivity(ADVISE_REGISTER_MESSAGE);
      return;
    }

    const {
      repository: { id, fullName, accessToken },
    } = conversation;

    const branches = await this.bitbucketService.getAllBranches(fullName, accessToken, 0, true);
    if (!branches) {
      await turnContext.sendActivity(DEFAULT_MESSAGE_ERROR);
    }

    const branchMigrated = (
      (await this.branch.findMany({
        where: {
          repository: {
            fullName,
          },
        },
      })) ?? []
    ).map(item => item.name);

    const listBranchData = [];
    branches.map(branch => {
      if (!branchMigrated.includes(branch.name)) {
        listBranchData.push({
          name: branch.name,
          updateAt: new Date(branch.target.date),
          repositoryId: id,
        });
      }
    });

    await this.branch.createMany({
      data: listBranchData,
    });

    await turnContext.sendActivity('Migrate branch success');
  }

  /**
   * Register new conversation
   *
   * @param {TurnContext} turnContext
   * @param {string[]} args
   */
  private async registerConversation(turnContext: TurnContext) {
    //Remove html tag
    const message = this.handleMessage(turnContext).replace(HTML_TAG_REGEX, '');

    const utterance = message.split(PREFIX_COMMAND_REGISTER_BOT);
    if (utterance.length == 2) {
      const conversationReference = TurnContext.getConversationReference(turnContext.activity);
      const conversationId = conversationReference.conversation.id;
      const isExisted = await this.conversation.findUnique({
        where: {
          conversationId: conversationId,
        },
      });
      if (isExisted) {
        await turnContext.sendActivity('Conversation is registered');
      } else {
        const conversationName = utterance[1];
        const rootAdmin: AdminData[] = [
          {
            id: process.env.ROOT_ADMIN_ID,
            name: 'Root admin',
          },
        ];
        await this.conversation.create({
          data: {
            conversationReference: JSON.parse(JSON.stringify(conversationReference)),
            conversationName,
            conversationId,
            isGroup: conversationReference.conversation.isGroup ?? false,
            admin: rootAdmin,
          },
        });

        await turnContext.sendActivity('Conversation is registered');
      }
    } else {
      await turnContext.sendActivity(DEFAULT_MESSAGE);
    }
  }

  /**
   * Method check list invalid branch and add process to queue if needed
   *
   * @param {TurnContext} turnContext
   * @param {string[]} args
   */
  private async checkListInvalidBranch(turnContext: TurnContext, args: string[]) {
    let day = 0;
    let countParamDay = 0;
    args.map(item => {
      const argsData = item.split('=');
      if (argsData[0] == 'day') {
        if (!isNaN(Number(argsData[1]))) {
          day = Number(argsData[1]);
          countParamDay++;
        }
      }
    });
    if (countParamDay != 1 || !day) {
      await turnContext.sendActivity(DEFAULT_MESSAGE);
    } else {
      const conversationReference = TurnContext.getConversationReference(turnContext.activity);
      const { id: messageId } = await turnContext.sendActivity(`${getBoldMessage('Checking list invalid branch . . .')}`);
      const queueData = { queueName: CHECK_BRANCH_INVALID_QUEUE, data: { day, conversationReference, messageId } };
      await this.amqpService.handleQueue(queueData);
    }
  }

  /**
   * Method handle queue check invalid branch
   *
   * @param {Partial<ConversationReference>} conversationReference
   * @param {number} day
   * @param {string} messageId
   */
  public async handleListInvalidBranch(conversationReference: Partial<ConversationReference>, day: number, messageId: string) {
    const conversation = await this.conversation.findUnique({
      where: {
        conversationId: conversationReference.conversation.id,
      },
      include: {
        repository: true,
      },
    });
    if (conversation) {
      const branches = await this.bitbucketService.getAllBranchesInvalid(conversation.repository.fullName, conversation.repository.accessToken, day);
      if (!branches) {
        await this.continueConversation(conversationReference, DEFAULT_MESSAGE_ERROR);
      }
      let message = getBoldMessage('List branch invalid:\n');
      branches.map(item => {
        message = `${message} ${getBoldMessage(`${item.name} :`)} ${this.bitbucketService.getBranchLink(
          conversation.repository.fullName,
          item.name,
        )} \n`;
      });
      await this.continueConversation(conversationReference, message, false, messageId);
    }
  }

  /**
   * Method continue conversation
   *
   * @param {Partial<ConversationReference>} conversationReference
   * @param {string} message
   */
  public continueConversation = async (
    conversationReference: Partial<ConversationReference>,
    message: string,
    tagAll?: boolean,
    messageId?: string,
  ) => {
    const continuationTurnContext = new TurnContext(this.adapter, conversationReference);
    const messageToSend = tagAll ? `<at id="*">all</at> ${message}` : message;
    if (messageId) {
      const newActivity = MessageFactory.text(messageToSend);
      newActivity.id = messageId;

      await continuationTurnContext.updateActivity(newActivity);
    } else {
      await continuationTurnContext.sendActivity(messageToSend);
    }
  };

  /**
   * Method handle event new branch created
   *
   * @param {string} repoName
   * @param {string} branchName
   * @param {string} authorName
   */
  public handleNewBranch = async (repoName: string, branchName: string, authorName: string) => {
    const repository = await this.repository.findUnique({
      where: {
        fullName: repoName,
      },
      include: {
        conversations: true,
      },
    });

    if (repository) {
      const { success, data } = await this.bitbucketService.getBranchModels(repoName, repository.accessToken);
      if (success && data) {
        const isUptoDate = await this.bitbucketService.isUptoDate(repoName, data.production.name, branchName, repository.accessToken);
        await this.branch.create({
          data: {
            repositoryId: repository.id,
            name: branchName,
            updateAt: new Date(),
            isUptoDate,
          },
        });
        if (!isUptoDate) {
          const message = `Invalid: Branch ${branchName} is not up to date with branch ${data.production.name} \n Commit by: ${authorName}`;
          const conversations = repository.conversations;
          await Promise.all(
            conversations.map(conversation => {
              const conversationReference = conversation.conversationReference as Partial<ConversationReference>;
              this.continueConversation(conversationReference, message);
            }),
          );
        }
      } else {
        await this.branch.create({
          data: {
            repositoryId: repository.id,
            name: branchName,
            updateAt: new Date(),
          },
        });

        const conversations = repository.conversations;
        await Promise.all(
          conversations.map(async conversation => {
            const conversationReference = conversation.conversationReference as Partial<ConversationReference>;
            await this.continueConversation(conversationReference, DEFAULT_MESSAGE_ERROR);
          }),
        );
      }
    }
  };

  /**
   * Method send typing message
   *
   * @param {Partial<ConversationReference>} conversationReference
   */
  public async sendTyping(conversationReference: Partial<ConversationReference>) {
    const continuationTurnContext = new TurnContext(this.adapter, conversationReference);
    await continuationTurnContext.sendActivities([{ type: 'typing' }]);
  }

  /**
   * Method handle faq
   *
   * @param {TurnContext} turnContext
   * @returns
   */
  private async handleFAQs(turnContext: TurnContext) {
    const message = this.handleMessage(turnContext);
    const faqs = (await this.command.findMany()) ?? [];
    const faqSelected = faqs.find(faq => faq.command.toLowerCase() === message.toLowerCase());
    if (!faqSelected) {
      return false;
    }

    await turnContext.sendActivity(faqSelected.replyContent);

    return true;
  }
}

export default MessageService;
