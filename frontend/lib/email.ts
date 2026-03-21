import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@weboask.com';
const FROM_NAME = process.env.FROM_NAME || 'WeboAsk';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://weboask.com';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: EmailOptions): Promise<boolean> {
  if (!resend) {
    console.log('Email service not configured, skipping email to:', to);
    return false;
  }

  try {
    await resend.emails.send({
      from: `${FROM_NAME} <${FROM_EMAIL}>`,
      to,
      subject,
      html
    });
    return true;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
}

// Email templates
export async function sendNewAnswerEmail(
  to: string,
  username: string,
  questionTitle: string,
  questionSlug: string,
  answererName: string
): Promise<boolean> {
  const questionUrl = `${APP_URL}/questions/${questionSlug}`;
  
  return sendEmail({
    to,
    subject: `New answer on your question: ${questionTitle}`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(to right, #9333ea, #db2777); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .header h1 { color: white; margin: 0; font-size: 24px; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
            .button { display: inline-block; background: linear-gradient(to right, #9333ea, #db2777); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>WeboAsk</h1>
            </div>
            <div class="content">
              <p>Hi ${username},</p>
              <p><strong>${answererName}</strong> just answered your question:</p>
              <p style="font-size: 18px; color: #1f2937; margin: 20px 0;">"${questionTitle}"</p>
              <p>Check out the answer and mark it as accepted if it solved your problem!</p>
              <a href="${questionUrl}" class="button">View Answer</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${APP_URL}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `
  });
}

export async function sendAnswerAcceptedEmail(
  to: string,
  username: string,
  questionTitle: string,
  questionSlug: string
): Promise<boolean> {
  const questionUrl = `${APP_URL}/questions/${questionSlug}`;
  
  return sendEmail({
    to,
    subject: `Your answer was accepted!`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(to right, #9333ea, #db2777); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .header h1 { color: white; margin: 0; font-size: 24px; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
            .badge { display: inline-block; background: #10b981; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; margin: 20px 0; }
            .button { display: inline-block; background: linear-gradient(to right, #9333ea, #db2777); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>WeboAsk</h1>
            </div>
            <div class="content">
              <p>Hi ${username},</p>
              <p>Great news! 🎉</p>
              <div class="badge">+15 Reputation</div>
              <p>Your answer on the question below was marked as the best answer:</p>
              <p style="font-size: 18px; color: #1f2937; margin: 20px 0;">"${questionTitle}"</p>
              <a href="${questionUrl}" class="button">View Question</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${APP_URL}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `
  });
}

export async function sendUpvoteEmail(
  to: string,
  username: string,
  contentType: 'question' | 'answer',
  contentTitle: string,
  contentUrl: string
): Promise<boolean> {
  return sendEmail({
    to,
    subject: `Your ${contentType} received an upvote!`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(to right, #9333ea, #db2777); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .header h1 { color: white; margin: 0; font-size: 24px; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
            .badge { display: inline-block; background: #8b5cf6; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; margin: 20px 0; }
            .button { display: inline-block; background: linear-gradient(to right, #9333ea, #db2777); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>WeboAsk</h1>
            </div>
            <div class="content">
              <p>Hi ${username},</p>
              <p>Someone just upvoted your ${contentType}! 👍</p>
              <div class="badge">+10 Reputation</div>
              <p style="font-size: 16px; color: #1f2937; margin: 20px 0;">"${contentTitle}"</p>
              <a href="${APP_URL}${contentUrl}" class="button">View ${contentType}</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${APP_URL}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `
  });
}

export async function sendAchievementEmail(
  to: string,
  username: string,
  achievementName: string,
  achievementDescription: string,
  achievementIcon: string,
  points: number
): Promise<boolean> {
  return sendEmail({
    to,
    subject: `Achievement Unlocked: ${achievementName}! 🏆`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(to right, #9333ea, #db2777); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .header h1 { color: white; margin: 0; font-size: 24px; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; text-align: center; }
            .achievement { font-size: 64px; margin: 20px 0; }
            .badge { display: inline-block; background: #f59e0b; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; }
            .button { display: inline-block; background: linear-gradient(to right, #9333ea, #db2777); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>WeboAsk</h1>
            </div>
            <div class="content">
              <p>Hi ${username},</p>
              <p>Congratulations! You've unlocked a new achievement! 🎉</p>
              <div class="achievement">${achievementIcon}</div>
              <h2 style="margin: 0;">${achievementName}</h2>
              <p style="color: #6b7280;">${achievementDescription}</p>
              <div class="badge">+${points} Achievement Points</div>
              <br>
              <a href="${APP_URL}/achievements" class="button">View All Achievements</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${APP_URL}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `
  });
}
