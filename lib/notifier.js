/**
 * lib/notifier.js
 * Sends daily shortlisted jobs notification to your Telegram channel or direct chat.
 */

async function sendTelegramAlert(topJobs, profile) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  const top3 = topJobs.slice(0, 3);
  let message = `🚀 *Daily Junior Tech Matcher for ${profile.name}*\n\n`;
  message += `Found *${topJobs.length}* top-priority Junior/Associate opportunities today:\n\n`;

  top3.forEach((job, idx) => {
    message += `${idx + 1}. *${job.title}* @ *${job.company}*\n`;
    message += `   🎯 ATS Match: *${job.atsScore}%*\n`;
    message += `   📍 ${job.location}\n`;
    message += `   🔗 [Apply Here](${job.url})\n\n`;
  });

  message += `👉 *Open Dashboard*: \`c:\\Users\\user\\OneDrive\\Desktop\\JOBS\\output\\dashboard.html\``;

  if (token && chatId) {
    try {
      const url = `https://api.telegram.org/bot${token}/sendMessage`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: 'Markdown',
          disable_web_page_preview: true
        })
      });
      if (res.ok) {
        console.log('📲 Telegram daily alert sent successfully!');
        return true;
      }
    } catch (e) {
      console.warn('⚠️ Telegram notification failed:', e.message);
    }
  } else {
    console.log('💡 Note: Set TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID in .env to receive morning Telegram alerts.');
  }

  return false;
}

module.exports = { sendTelegramAlert };
