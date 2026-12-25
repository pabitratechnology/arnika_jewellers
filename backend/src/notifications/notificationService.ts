import nodemailer from 'nodemailer';
import { v4 as uuid } from 'uuid';
import { env } from '../config/env';
import { getDb } from '../database/connection';
import { notifications, notificationTemplates } from '../database/schema';
import { and, eq } from 'drizzle-orm';

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!transporter && env.SMTP_HOST && env.SMTP_USER) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  }
  return transporter;
}

export async function sendNotification(params: {
  userId: string;
  email?: string;
  event: string;
  title: string;
  message: string;
  variables?: Record<string, string | number>;
  data?: unknown;
}) {
  const db = getDb();

  // Always record in-app notification
  db.insert(notifications)
    .values({
      id: uuid(),
      userId: params.userId,
      channel: 'in_app',
      event: params.event,
      title: params.title,
      message: params.message,
      dataJson: params.data ? JSON.stringify(params.data) : null,
      isRead: false,
    })
    .run();

  // Render email template if present
  const tpl = db
    .select()
    .from(notificationTemplates)
    .where(and(eq(notificationTemplates.event, params.event), eq(notificationTemplates.channel, 'email'), eq(notificationTemplates.isActive, true)))
    .get();

  let subject = params.title;
  let body = params.message;

  if (tpl) {
    subject = tpl.subject || params.title;
    body = tpl.bodyTemplate;
    if (params.variables) {
      for (const [k, v] of Object.entries(params.variables)) {
        const regex = new RegExp(`{{\\s*${k}\\s*}}`, 'g');
        subject = subject.replace(regex, String(v));
        body = body.replace(regex, String(v));
      }
    }
  }

  const mailer = getTransporter();
  if (mailer && params.email) {
    try {
      await mailer.sendMail({
        from: env.EMAIL_FROM,
        to: params.email,
        subject,
        text: body,
        html: `<div style="font-family:Georgia,serif;color:#292522;background:#F7F3EC;padding:24px;"><h2 style="color:#4A272B;">${subject}</h2><p>${body}</p></div>`,
      });
    } catch (err) {
      console.warn('Email dispatch skipped/failed:', (err as Error).message);
    }
  }
}
