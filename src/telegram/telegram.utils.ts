import { Context } from 'telegraf';

export type TelegramContext = Context & {
  message: {
    message_id: number;
    from: {
      id: number;
      is_bot: boolean;
      first_name: string;
      username: string;
      language_code: string;
    };
    chat: {
      id: number;
      first_name: string;
      username: string;
      type: string;
    };
    date: number;
    reply_to_message: {
      message_id: number;
      from: {
        id: number;
        is_bot: true;
        first_name: string;
        username: string;
      };
      chat: {
        id: number;
        first_name: string;
        username: string;
        type: string;
      };
      date: number;
      text: string;
    };
    contact?: {
      phone_number: string;
      first_name: string;
      user_id: number;
    };
  };
};
