import { Resend } from 'resend';
import { env } from '../config/env';

const resend = new Resend(env.RESEND_API_KEY);
const defaultFrom = 'Support <support@nexusai.com>'; // Mock domain

export async function sendTicketCreatedEmail(to: string, customerName: string, ticketId: string, title: string) {
  if (!env.RESEND_API_KEY) {
    console.log(`[Email] Mock send to ${to}: Ticket Created - ${title}`);
    return;
  }

  try {
    await resend.emails.send({
      from: defaultFrom,
      to,
      subject: `[Ticket #${ticketId.substring(0, 8)}] We've received your request`,
      html: `
        <h2>Hi ${customerName},</h2>
        <p>We have received your support request regarding "<strong>${title}</strong>".</p>
        <p>Our team is reviewing it and will get back to you shortly.</p>
        <br/>
        <p>Best regards,<br/>The Support Team</p>
      `,
    });
  } catch (error) {
    console.error('Failed to send email:', error);
  }
}

export async function sendTicketResolvedEmail(to: string, customerName: string, ticketId: string, title: string) {
  if (!env.RESEND_API_KEY) {
    console.log(`[Email] Mock send to ${to}: Ticket Resolved - ${title}`);
    return;
  }

  try {
    await resend.emails.send({
      from: defaultFrom,
      to,
      subject: `[Ticket #${ticketId.substring(0, 8)}] Resolved: ${title}`,
      html: `
        <h2>Hi ${customerName},</h2>
        <p>Your support ticket "<strong>${title}</strong>" has been marked as resolved.</p>
        <p>If you need further assistance, please reply to this email or start a new chat on our website.</p>
        <br/>
        <p>Best regards,<br/>The Support Team</p>
      `,
    });
  } catch (error) {
    console.error('Failed to send email:', error);
  }
}
