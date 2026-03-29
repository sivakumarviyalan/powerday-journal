import Dexie, { type Table } from 'dexie';
import CryptoJS from 'crypto-js';
import type { JournalEntry } from './types';

export class JournalDatabase extends Dexie {
  entries!: Table<{ id: string; encryptedData: string }>;

  constructor() {
    super('JournalDatabase');
    this.version(1).stores({
      entries: 'id' // Primary key is the date string YYYY-MM-DD
    });
  }

  async saveEntry(entry: JournalEntry, masterKey: string) {
    const encryptedData = CryptoJS.AES.encrypt(JSON.stringify(entry), masterKey).toString();
    await this.entries.put({ id: entry.id, encryptedData });
  }

  async getEntry(id: string, masterKey: string): Promise<JournalEntry | null> {
    const record = await this.entries.get(id);
    if (!record) return null;

    try {
      const bytes = CryptoJS.AES.decrypt(record.encryptedData, masterKey);
      const decryptedData = bytes.toString(CryptoJS.enc.Utf8);
      return JSON.parse(decryptedData);
    } catch (e) {
      console.error('Failed to decrypt entry', e);
      return null;
    }
  }

  async getAllEntries(masterKey: string): Promise<JournalEntry[]> {
    const records = await this.entries.toArray();
    const entries: JournalEntry[] = [];

    for (const record of records) {
      try {
        const bytes = CryptoJS.AES.decrypt(record.encryptedData, masterKey);
        const decryptedData = bytes.toString(CryptoJS.enc.Utf8);
        entries.push(JSON.parse(decryptedData));
      } catch (e) {
        console.error('Failed to decrypt entry', record.id, e);
      }
    }

    return entries.sort((a, b) => b.createdAt - a.createdAt);
  }
}

export const db = new JournalDatabase();
