import { DEFAULT_MESSAGE } from '@/utils/const';
import OpenAI from 'openai';
import { logger } from '@/utils/logger';

export class OpenAIService {
  private openAI = new OpenAI({
    apiKey: process.env.GPT_API_KEY,
  });

  /**
   * Method get response message from AI
   *
   * @param {string} content
   * @returns {Promise<string>}
   */
  public chatWithAI = async (content: string): Promise<string> => {
    const params: OpenAI.Chat.ChatCompletionCreateParams = {
      messages: [{ role: 'user', content }],
      model: 'gpt-3.5-turbo',
    };

    try {
      const chatCompletion = await this.openAI.chat.completions.create(params);

      return chatCompletion.choices[0].message.content;
    } catch (error) {
      logger.error(`Error generate response AI: ${error.message}`);
      return DEFAULT_MESSAGE;
    }
  };
}
