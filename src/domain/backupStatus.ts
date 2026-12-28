/** Milliseconds since 1970, in UTC. */
type Timestamp = number;

const DAY = 86_400_000;
export const OVERDUE_AFTER = 3 * DAY;

export interface BackupRecord {
  lastBackupAt: Timestamp | null;
  /** The oldest change that no backup holds. */
  firstUnsavedChangeAt: Timestamp | null;
  lastChangeAt: Timestamp | null;
  remindAfter: Timestamp | null;
}

export type BackupStatus = 'backed-up' | 'due' | 'overdue';

export const NEVER_CHANGED: BackupRecord = {
  lastBackupAt: null,
  firstUnsavedChangeAt: null,
  lastChangeAt: null,
  remindAfter: null,
};

export function backupStatus(record: BackupRecord, now: Timestamp): BackupStatus {
  if (record.firstUnsavedChangeAt === null) return 'backed-up';
  return now - record.firstUnsavedChangeAt >= OVERDUE_AFTER ? 'overdue' : 'due';
}

export function recordChange(record: BackupRecord, now: Timestamp): BackupRecord {
  return { ...record, firstUnsavedChangeAt: record.firstUnsavedChangeAt ?? now, lastChangeAt: now };
}

/** `madeAt` is when the backup was prepared, which can be a while before the user confirms it saved. */
export function recordBackup(record: BackupRecord, madeAt: Timestamp, now: Timestamp): BackupRecord {
  const changedSince = record.lastChangeAt !== null && record.lastChangeAt > madeAt;
  return {
    ...record,
    lastBackupAt: now,
    firstUnsavedChangeAt: changedSince ? record.lastChangeAt : null,
    remindAfter: null,
  };
}

/** The file turned out not to be saved. Goes back to the record `before` it, keeping any change made since. */
export function takeBackBackup(record: BackupRecord, before: BackupRecord): BackupRecord {
  return { ...before, firstUnsavedChangeAt: before.firstUnsavedChangeAt ?? record.firstUnsavedChangeAt, lastChangeAt: record.lastChangeAt };
}

export function shouldRemind(record: BackupRecord, now: Timestamp): boolean {
  return backupStatus(record, now) === 'overdue' && now >= (record.remindAfter ?? 0);
}

export function snoozeReminder(record: BackupRecord, now: Timestamp): BackupRecord {
  return { ...record, remindAfter: now + DAY };
}
