import amqplib, { Channel, Connection } from 'amqplib';

class AMQPService {
  private channel: Channel;
  private connection: Connection;

  /**
   * Push data to queue
   */
  public async handleQueue({ queueName, data }): Promise<void> {
    if (!this.channel) {
      await this.connect();
    }
    await this.channel.assertQueue(queueName);
    this.channel.sendToQueue(queueName, Buffer.from(JSON.stringify({ ...data })));
  }

  /**
   * Connect to amqp server
   */
  private async connect() {
    this.connection = await amqplib.connect(process.env.AMQP_URL);
    this.channel = await this.connection.createChannel();
  }
}

export default AMQPService;
