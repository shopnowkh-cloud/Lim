import TelegramBot from "node-telegram-bot-api";
import { generatePasswordSync, checkStrength } from "./password.js";
import { recordGeneration } from "./stats.js";
import { logger } from "./logger.js";

const token = process.env.TELEGRAM_BOT_TOKEN;

function formatStrength(s: string): string {
  const map: Record<string, string> = {
    weak: "🔴 Weak",
    fair: "🟠 Fair",
    good: "🟡 Good",
    strong: "🟢 Strong",
    "very-strong": "🔵 Very Strong",
  };
  return map[s] ?? s;
}

export function startTelegramBot(): void {
  if (!token) {
    logger.warn("TELEGRAM_BOT_TOKEN not set — Telegram bot disabled");
    return;
  }

  const bot = new TelegramBot(token, { polling: true });

  bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(
      chatId,
      `🔐 *Random Password Generator Bot*\n\nI generate strong, secure passwords for you.\n\n*Commands:*\n/password — Generate a 16-char password\n/password <length> — Specify length (4-128)\n/strong — Generate a very strong 32-char password\n/pin — Generate a 6-digit PIN\n/check <password> — Check password strength\n/help — Show this help`,
      { parse_mode: "Markdown" }
    );
  });

  bot.onText(/\/help/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(
      chatId,
      `🔐 *Random Password Generator Bot*\n\n*Commands:*\n/password — Generate a 16-char password\n/password <length> — Specify length (4-128)\n/strong — Generate a very strong 32-char password\n/pin — Generate a 6-digit PIN\n/check <password> — Check password strength`,
      { parse_mode: "Markdown" }
    );
  });

  bot.onText(/\/password(?:\s+(\d+))?/, (msg, match) => {
    const chatId = msg.chat.id;
    const rawLen = match?.[1];
    let length = 16;

    if (rawLen) {
      const parsed = parseInt(rawLen, 10);
      if (!isNaN(parsed)) {
        length = Math.min(128, Math.max(4, parsed));
      }
    }

    try {
      const password = generatePasswordSync({
        length,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
      });
      const result = checkStrength(password);
      recordGeneration({ length, strength: result.strength, timestamp: Date.now() });

      bot.sendMessage(
        chatId,
        `🔑 *Your Password*\n\`${password}\`\n\n📊 *Strength:* ${formatStrength(result.strength)}\n🔢 *Length:* ${length} chars\n⚡ *Entropy:* ${result.entropy} bits\n⏱ *Crack time:* ${result.crackTime}\n\n_Tap to copy the password above_`,
        { parse_mode: "Markdown" }
      );
    } catch (err) {
      logger.error({ err }, "Error generating password in Telegram bot");
      bot.sendMessage(chatId, "❌ Failed to generate password. Please try again.");
    }
  });

  bot.onText(/\/strong/, (msg) => {
    const chatId = msg.chat.id;
    try {
      const password = generatePasswordSync({
        length: 32,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
      });
      const result = checkStrength(password);
      recordGeneration({ length: 32, strength: result.strength, timestamp: Date.now() });

      bot.sendMessage(
        chatId,
        `🔑 *Strong Password (32 chars)*\n\`${password}\`\n\n📊 *Strength:* ${formatStrength(result.strength)}\n⚡ *Entropy:* ${result.entropy} bits\n⏱ *Crack time:* ${result.crackTime}`,
        { parse_mode: "Markdown" }
      );
    } catch (err) {
      logger.error({ err }, "Error generating strong password");
      bot.sendMessage(chatId, "❌ Failed to generate password. Please try again.");
    }
  });

  bot.onText(/\/pin/, (msg) => {
    const chatId = msg.chat.id;
    try {
      const password = generatePasswordSync({
        length: 6,
        uppercase: false,
        lowercase: false,
        numbers: true,
        symbols: false,
      });
      bot.sendMessage(chatId, `🔢 *Your 6-digit PIN*\n\`${password}\`\n\n_Use /password for a stronger password_`, {
        parse_mode: "Markdown",
      });
    } catch (err) {
      logger.error({ err }, "Error generating PIN");
      bot.sendMessage(chatId, "❌ Failed to generate PIN. Please try again.");
    }
  });

  bot.onText(/\/check (.+)/, (msg, match) => {
    const chatId = msg.chat.id;
    const password = match?.[1]?.trim();

    if (!password) {
      bot.sendMessage(chatId, "Usage: /check <your_password>");
      return;
    }

    try {
      const result = checkStrength(password);
      const feedbackText =
        result.feedback.length > 0
          ? `\n\n💡 *Tips:*\n${result.feedback.map((f) => `• ${f}`).join("\n")}`
          : "";

      bot.sendMessage(
        chatId,
        `🔍 *Password Strength Check*\n\n📊 *Strength:* ${formatStrength(result.strength)}\n⚡ *Entropy:* ${result.entropy} bits\n⏱ *Crack time:* ${result.crackTime}${feedbackText}`,
        { parse_mode: "Markdown" }
      );
    } catch (err) {
      logger.error({ err }, "Error checking password strength");
      bot.sendMessage(chatId, "❌ Failed to check password. Please try again.");
    }
  });

  logger.info("Telegram bot started (polling mode)");
}
