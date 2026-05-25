import * as crypto from 'crypto';

export class EncryptionService {
  private static readonly ALGORITHM = 'aes-256-gcm';
  private static readonly IV_LENGTH = 12;
  private static readonly SALT_LENGTH = 16;
  private static readonly KEY_LENGTH = 32;
  private static readonly ITERATIONS = 10000;

  /**
   * Generates a SHA-256 checksum hash of a buffer.
   * Useful for validating files post-upload to confirm integrity.
   */
  public static generateSHA256(data: Buffer): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Encrypts a buffer using AES-256-GCM.
   * Returns encrypted data along with key parameters required for server decryption.
   */
  public static encrypt(data: Buffer, masterKey: string): { 
    encryptedData: Buffer; 
    iv: string; 
    salt: string; 
    authTag: string; 
  } {
    const salt = crypto.randomBytes(this.SALT_LENGTH);
    const iv = crypto.randomBytes(this.IV_LENGTH);

    // Derive key using PBKDF2
    const key = crypto.pbkdf2Sync(masterKey, salt, this.ITERATIONS, this.KEY_LENGTH, 'sha256');

    const cipher = crypto.createCipheriv(this.ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      encryptedData: encrypted,
      iv: iv.toString('hex'),
      salt: salt.toString('hex'),
      authTag: authTag.toString('hex'),
    };
  }

  /**
   * Decrypts AES-256-GCM encrypted data buffer.
   */
  public static decrypt(
    encryptedData: Buffer,
    masterKey: string,
    ivHex: string,
    saltHex: string,
    authTagHex: string
  ): Buffer {
    const salt = Buffer.from(saltHex, 'hex');
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');

    const key = crypto.pbkdf2Sync(masterKey, salt, this.ITERATIONS, this.KEY_LENGTH, 'sha256');

    const decipher = crypto.createDecipheriv(this.ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    return Buffer.concat([decipher.update(encryptedData), decipher.final()]);
  }
}
