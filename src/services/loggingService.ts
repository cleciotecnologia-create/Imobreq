
import { collection, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export enum AuditSeverity {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical'
}

export interface AuditLog {
  tenantId: string;
  userId: string;
  userName: string;
  action: string;
  details?: string;
  timestamp: string;
  severity: AuditSeverity;
  ip?: string;
}

export const logAuditAction = async (log: Omit<AuditLog, 'timestamp'>) => {
  try {
    await addDoc(collection(db, 'audit_logs'), {
      ...log,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error("Audit Logging Failed:", err);
  }
};
