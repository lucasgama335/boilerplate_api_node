import { logger } from '@/common/utils/logger';
import { env } from '@/env';
import nodemailer from 'nodemailer';

export interface IMailProvider {
    sendMail(to: string, subject: string, body: string): Promise<void>;
}

export const mailTransporter = () => {
    return nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE === 'true' || false, // true for 465, false for other ports
        auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
        },
    });
};

export class MailProvider implements IMailProvider {
    constructor(private transporter: ReturnType<typeof mailTransporter>) {}

    async checkConnection(): Promise<boolean> {
        try {
            await this.transporter.verify();
            if (env.NODE_ENV === 'development') console.log('Conexão SMTP bem-sucedida.');
            return true;
        } catch (error) {
            if (env.NODE_ENV === 'development') console.error('Falha ao conectar ao servidor SMTP:', error);
            logger.info({ error }, 'Falha ao conectar ao servidor SMTP.');
            return false;
        }
    }

    async sendMail(to: string, subject: string, body: string): Promise<void> {
        if (await this.checkConnection()) {
            try {
                const mailResponse = await this.transporter.sendMail({
                    from: env.SMTP_FROM || 'Email Provider',
                    to,
                    subject,
                    html: body,
                });
                if (env.NODE_ENV === 'development') {
                    console.log('Email enviado:', mailResponse);
                    // Preview URL is only available when using an Ethereal test account
                    console.log('URL de Pre-visualização: %s', nodemailer.getTestMessageUrl(mailResponse));
                }
            } catch (error) {
                if (env.NODE_ENV === 'development') console.error('Erro ao enviar email:', error);
                logger.info({ error }, 'Erro ao enviar email. Verifique as configurações do servidor SMTP.');
                throw error;
            }
        }
    }
}
