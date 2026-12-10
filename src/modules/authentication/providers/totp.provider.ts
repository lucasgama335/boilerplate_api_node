import { env } from '@/env';
import crypto from 'node:crypto';
import * as OTPAuth from 'otpauth';

export interface GeneratedTotpSetup {
    secretBase32: string;
    otpauthUrl: string;
}

export interface ITotpProvider {
    generateSecret(accountEmail: string): GeneratedTotpSetup;
    /**
     * Valida o código de 6 dígitos na janela ±1 step (90s totais).
     * Retorna o número absoluto do time-step validado (para proteção anti-replay) ou null se inválido.
     */
    verifyCode(secretBase32: string, code: string, timestampMs?: number): number | null;
    encryptSecret(secretBase32: string): string;
    decryptSecret(encrypted: string): string | null;
    generateBackupCodes(count?: number): string[];
    hashBackupCode(userId: string, rawCode: string): string;
}

const TOTP_PERIOD_SECONDS = 30;
const BACKUP_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 chars sem ambíguos (0/O, 1/I)

const TOTP_ENCRYPTION_KEY = Buffer.from(crypto.hkdfSync('sha256', env.TWO_FACTOR_ENCRYPTION_KEY, 'auth-totp-secret-salt', 'totp-secret-v1', 32));
const BACKUP_CODE_HMAC_KEY = Buffer.from(crypto.hkdfSync('sha256', env.TWO_FACTOR_ENCRYPTION_KEY, 'auth-backup-code-salt', 'backup-code-v1', 32));

function generateSingleBackupCode(): string {
    const bytes = crypto.randomBytes(10);
    let chars = '';
    for (let i = 0; i < 10; i++) {
        chars += BACKUP_CODE_ALPHABET[bytes[i] & 31];
    }
    // Formato XXXX-XXXX-XX (50 bits de entropia por código)
    return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 10)}`;
}

export class OtpAuthTotpProvider implements ITotpProvider {
    generateSecret(accountEmail: string): GeneratedTotpSetup {
        const secret = new OTPAuth.Secret({ size: 20 }); // 160 bits (RFC 4226 / RFC 6238)
        const totp = new OTPAuth.TOTP({
            issuer: env.TOTP_ISSUER,
            label: accountEmail,
            algorithm: 'SHA1',
            digits: 6,
            period: TOTP_PERIOD_SECONDS,
            secret,
        });

        return {
            secretBase32: secret.base32,
            otpauthUrl: totp.toString(),
        };
    }

    verifyCode(secretBase32: string, code: string, timestampMs = Date.now()): number | null {
        const normalizedCode = code.trim();
        if (!/^\d{6}$/.test(normalizedCode)) {
            return null;
        }

        const totp = new OTPAuth.TOTP({
            issuer: env.TOTP_ISSUER,
            algorithm: 'SHA1',
            digits: 6,
            period: TOTP_PERIOD_SECONDS,
            secret: OTPAuth.Secret.fromBase32(secretBase32),
        });

        const delta = totp.validate({ token: normalizedCode, window: 1, timestamp: timestampMs });
        if (delta === null) {
            return null;
        }

        const currentCounter = Math.floor(timestampMs / 1000 / TOTP_PERIOD_SECONDS);
        return currentCounter + delta;
    }

    encryptSecret(secretBase32: string): string {
        const iv = crypto.randomBytes(12);
        const cipher = crypto.createCipheriv('aes-256-gcm', TOTP_ENCRYPTION_KEY, iv);
        const encrypted = Buffer.concat([cipher.update(secretBase32, 'utf8'), cipher.final()]);
        const authTag = cipher.getAuthTag();

        return `${iv.toString('base64')}.${authTag.toString('base64')}.${encrypted.toString('base64')}`;
    }

    decryptSecret(encrypted: string): string | null {
        try {
            const [ivB64, tagB64, dataB64] = encrypted.split('.');
            if (!ivB64 || !tagB64 || !dataB64) return null;

            const decipher = crypto.createDecipheriv('aes-256-gcm', TOTP_ENCRYPTION_KEY, Buffer.from(ivB64, 'base64'));
            decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
            const decrypted = Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]);

            return decrypted.toString('utf8');
        } catch {
            return null;
        }
    }

    generateBackupCodes(count = 8): string[] {
        const codes = new Set<string>();
        while (codes.size < count) {
            codes.add(generateSingleBackupCode());
        }
        return [...codes];
    }

    hashBackupCode(userId: string, rawCode: string): string {
        const normalized = rawCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        return crypto.createHmac('sha256', BACKUP_CODE_HMAC_KEY).update(`${userId}:${normalized}`).digest('hex');
    }
}
