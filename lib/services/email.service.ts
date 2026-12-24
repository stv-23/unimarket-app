import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";
import { env } from "@/lib/config/env";
import { AppError } from "@/lib/http/errors";

interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

let smtpTransporter: Transporter | null = null;
let resendClient: Resend | null = null;

function getResendClient(): Resend | null {
  if (!env.resendApiKey) return null;
  if (!resendClient) {
    resendClient = new Resend(env.resendApiKey);
  }
  return resendClient;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSmtpTransporter(): Transporter | null {
  const smtp = env.smtp;
  if (!smtp.isConfigured) return null;

  if (!smtpTransporter) {
    smtpTransporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    });
  }

  return smtpTransporter;
}

/**
 * True when a real email provider (Resend or SMTP) is configured.
 * Placeholder credentials from env.example are ignored and count as unconfigured.
 */
export function isEmailDeliveryConfigured(): boolean {
  return Boolean(env.resendApiKey) || env.smtp.isConfigured;
}

function logDevEmailFallback(message: EmailMessage): void {
  if (env.isProduction) return;
  console.info("[Email dev fallback] Email delivery unavailable; message contents:", {
    to: message.to,
    subject: message.subject,
    text: message.text,
  });
}

async function sendViaResend(client: Resend, message: EmailMessage): Promise<void> {
  const { error } = await client.emails.send({
    from: env.resendFromEmail,
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });

  if (error) {
    throw new Error(`Resend rejected the message: ${error.name}: ${error.message}`);
  }
}

async function sendViaSmtp(transporter: Transporter, message: EmailMessage): Promise<void> {
  await transporter.sendMail({
    from: env.smtp.from,
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });
}

/**
 * Provider resolution chain: SMTP (primary when configured, e.g. Brevo/Gmail) ->
 * Resend (fallback) -> dev console logging. Any delivery failure is logged;
 * outside production the caller gets a thrown error so password recovery can
 * hand back a usable dev link instead of a silently lost email.
 */
async function sendEmail(message: EmailMessage): Promise<void> {
  const failures: string[] = [];

  const transporter = getSmtpTransporter();
  if (transporter) {
    try {
      await sendViaSmtp(transporter, message);
      return;
    } catch (error) {
      failures.push(error instanceof Error ? error.message : String(error));
      console.error("SMTP email delivery error:", error);
    }
  }

  const resend = getResendClient();
  if (resend) {
    try {
      await sendViaResend(resend, message);
      return;
    } catch (error) {
      failures.push(error instanceof Error ? error.message : String(error));
      console.error("Resend email delivery error:", error);
    }
  }

  // Development fallback: makes password recovery testable without a working provider.
  if (!env.isProduction) {
    logDevEmailFallback(message);
    // No provider was even configured: treat the console output as the delivery.
    if (failures.length === 0) return;
  }

  if (failures.length === 0) {
    throw new AppError("El servicio de correo no está configurado", 503, "SERVICE_UNAVAILABLE");
  }

  throw new AppError(
    "No se pudo enviar el correo. Inténtalo de nuevo en unos minutos.",
    502,
    "EMAIL_DELIVERY_FAILED"
  );
}

export async function sendVerificationCodeEmail(email: string, code: string): Promise<void> {
  const safeCode = escapeHtml(code);

  await sendEmail({
    to: email,
    subject: "Tu código de verificación - UniMarket",
    text: `Tu código de verificación de UniMarket es: ${code}. Expira en 10 minutos.`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
        <h2 style="color: #3b82f6; margin-top: 0;">UniMarket</h2>
        <p>Usa el siguiente código para verificar tu correo electrónico:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; padding: 16px; background: #1e293b; border-radius: 8px; margin: 20px 0;">
          ${safeCode}
        </div>
        <p style="color: #94a3b8; font-size: 13px;">Este código expira en 10 minutos. Si no solicitaste esta verificación, ignora este mensaje.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(email: string, resetUrl: string): Promise<void> {
  const safeUrl = escapeHtml(resetUrl);

  await sendEmail({
    to: email,
    subject: "Restablecer contraseña - UniMarket",
    text: `Haz clic en este enlace para restablecer tu contraseña (expira en 1 hora): ${resetUrl}`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
        <h2 style="color: #3b82f6; margin-top: 0;">Recuperar contraseña</h2>
        <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en UniMarket.</p>
        <p style="margin: 24px 0;">
          <a href="${safeUrl}" style="display: inline-block; background: #3b82f6; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: bold;">
            Restablecer contraseña
          </a>
        </p>
        <p style="color: #94a3b8; font-size: 13px;">Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
        <p style="word-break: break-all; color: #93c5fd; font-size: 12px;">${safeUrl}</p>
        <p style="color: #94a3b8; font-size: 13px;">Este enlace expira en 1 hora. Si no hiciste esta solicitud, puedes ignorar este correo.</p>
      </div>
    `,
  });
}

export interface ListingReportInput {
  reporterUserId: number;
  reporterEmail: string;
  productId: number;
  productTitle: string;
  reason: string;
  details: string;
}

export async function sendListingReportEmail(report: ListingReportInput): Promise<void> {
  console.warn("[Moderation Report]", {
    productId: report.productId,
    reporterUserId: report.reporterUserId,
    reason: report.reason,
  });

  await sendEmail({
    to: env.moderationEmail,
    subject: `[Reporte UniMarket] Producto #${report.productId}: ${report.reason}`,
    text: `Nuevo reporte de publicación (#${report.productId} - ${report.productTitle}). Motivo: ${report.reason}. Reportado por: ${report.reporterEmail}. Detalles: ${report.details}`,
    html: `
      <div style="font-family: sans-serif; max-width: 520px; padding: 20px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
        <h2 style="color: #ef4444; margin-top: 0;">Nuevo reporte de publicación</h2>
        <p><strong>Producto:</strong> #${report.productId} — ${escapeHtml(report.productTitle)}</p>
        <p><strong>Motivo:</strong> ${escapeHtml(report.reason)}</p>
        <p><strong>Reportado por:</strong> Usuario #${report.reporterUserId} (${escapeHtml(report.reporterEmail)})</p>
        <p><strong>Detalles:</strong></p>
        <p style="background: #1e293b; padding: 12px; border-radius: 8px;">${escapeHtml(report.details)}</p>
      </div>
    `,
  }).catch((err) => {
    console.error("Failed to dispatch moderation report email:", err);
  });
}
