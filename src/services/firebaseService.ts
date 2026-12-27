import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  writeBatch,
  Unsubscribe,
  where,
  getDocs,
} from 'firebase/firestore';
import { getFirestoreDb } from '../config/firebase';
import { Transaction, SettlementRecord, ExpenseGroup, AppNotification, UserProfile } from '../types';

/**
 * Real-time listener for group transactions
 */
export const subscribeToCloudTransactions = (
  groupId: string,
  onUpdate: (transactions: Transaction[]) => void
): Unsubscribe | null => {
  const db = getFirestoreDb();
  if (!db || !groupId) return null;

  try {
    const q = query(
      collection(db, 'groups', groupId, 'transactions'),
      orderBy('date', 'desc')
    );

    return onSnapshot(
      q,
      (snapshot) => {
        const txs: Transaction[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as Transaction;
          txs.push({
            ...data,
            id: docSnap.id,
          });
        });
        onUpdate(txs);
      },
      (error) => {
        console.warn('Cloud transactions listener error:', error);
      }
    );
  } catch (error) {
    console.warn('Could not subscribe to cloud transactions:', error);
    return null;
  }
};

/**
 * Real-time listener for group metadata (members, host, pending approval)
 */
export const subscribeToCloudGroup = (
  groupId: string,
  onUpdate: (group: ExpenseGroup) => void
): Unsubscribe | null => {
  const db = getFirestoreDb();
  if (!db || !groupId) return null;

  try {
    const groupRef = doc(db, 'groups', groupId);
    return onSnapshot(
      groupRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const groupData = docSnap.data() as ExpenseGroup;
          onUpdate({ ...groupData, id: docSnap.id });
        }
      },
      (error) => {
        console.warn('Cloud group listener error:', error);
      }
    );
  } catch (error) {
    console.warn('Could not subscribe to cloud group:', error);
    return null;
  }
};

/**
 * Real-time listener for group notifications
 */
export const subscribeToCloudNotifications = (
  groupId: string,
  currentUid: string,
  onNewNotification: (notification: AppNotification) => void
): Unsubscribe | null => {
  const db = getFirestoreDb();
  if (!db || !groupId) return null;

  let isFirstLoad = true;

  try {
    const q = query(
      collection(db, 'groups', groupId, 'notifications'),
      orderBy('timestamp', 'desc'),
      limit(5)
    );

    return onSnapshot(
      q,
      (snapshot) => {
        // Skip emitting on initial snapshot load so user isn't spammed with old history
        if (isFirstLoad) {
          isFirstLoad = false;
          return;
        }

        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const notif = change.doc.data() as AppNotification;
            // Only trigger if notification was sent by another member
            if (notif.senderId !== currentUid) {
              onNewNotification(notif);
            }
          }
        });
      },
      (error) => {
        console.warn('Cloud notifications listener error:', error);
      }
    );
  } catch (error) {
    console.warn('Could not subscribe to cloud notifications:', error);
    return null;
  }
};

/**
 * Real-time listener for settlement history
 */
export const subscribeToCloudSettlements = (
  groupId: string,
  onUpdate: (settlements: SettlementRecord[]) => void
): Unsubscribe | null => {
  const db = getFirestoreDb();
  if (!db || !groupId) return null;

  try {
    const q = query(
      collection(db, 'groups', groupId, 'settlements'),
      orderBy('settledAt', 'desc')
    );

    return onSnapshot(
      q,
      (snapshot) => {
        const list: SettlementRecord[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as SettlementRecord);
        });
        onUpdate(list);
      },
      (error) => {
        console.warn('Cloud settlements listener error:', error);
      }
    );
  } catch (error) {
    console.warn('Could not subscribe to cloud settlements:', error);
    return null;
  }
};

/**
 * Remove all undefined values recursively to comply with Firestore strict typing
 */
export const sanitizeForFirestore = <T extends Record<string, any>>(obj: T): T => {
  if (!obj || typeof obj !== 'object') return obj;
  const cleaned: any = Array.isArray(obj) ? [] : {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
        cleaned[key] = sanitizeForFirestore(value);
      } else {
        cleaned[key] = value;
      }
    }
  }
  return cleaned;
};

/**
 * Push new transaction to Cloud
 */
export const cloudSaveTransaction = async (groupId: string, tx: Transaction): Promise<void> => {
  const db = getFirestoreDb();
  if (!db || !groupId || !tx) return;

  try {
    const txRef = doc(db, 'groups', groupId, 'transactions', tx.id);
    await setDoc(txRef, sanitizeForFirestore(tx));
  } catch (error) {
    console.warn('Could not save transaction to cloud:', error);
  }
};

/**
 * Delete transaction on Cloud
 */
export const cloudDeleteTransaction = async (groupId: string, txId: string): Promise<void> => {
  const db = getFirestoreDb();
  if (!db || !groupId) return;

  try {
    const txRef = doc(db, 'groups', groupId, 'transactions', txId);
    await deleteDoc(txRef);
  } catch (error) {
    console.warn('Could not delete transaction on cloud:', error);
  }
};

/**
 * Update Group info on Cloud (approval, member lists, invite code)
 */
export const cloudUpdateGroup = async (group: ExpenseGroup): Promise<void> => {
  const db = getFirestoreDb();
  if (!db || !group.id) return;

  try {
    const groupRef = doc(db, 'groups', group.id);
    await setDoc(groupRef, sanitizeForFirestore(group), { merge: true });
  } catch (error) {
    console.warn('Could not update group on cloud:', error);
  }
};

/**
 * Save settled cycle record to Cloud
 */
export const cloudSaveSettlement = async (groupId: string, settlement: SettlementRecord): Promise<void> => {
  const db = getFirestoreDb();
  if (!db || !groupId || !settlement) return;

  try {
    const settleRef = doc(db, 'groups', groupId, 'settlements', settlement.id);
    await setDoc(settleRef, sanitizeForFirestore(settlement));
  } catch (error) {
    console.warn('Could not save settlement to cloud:', error);
  }
};

/**
 * Broadcast notification to Cloud so other devices receive real-time push
 */
export const cloudBroadcastNotification = async (groupId: string, notif: AppNotification): Promise<void> => {
  const db = getFirestoreDb();
  if (!db || !groupId || !notif) return;

  try {
    const notifRef = doc(db, 'groups', groupId, 'notifications', notif.id);
    await setDoc(notifRef, sanitizeForFirestore(notif));
  } catch (error) {
    console.warn('Could not broadcast notification to cloud:', error);
  }
};

/**
 * Sync entire local data to Cloud in batch (initial population)
 */
export const cloudSyncInitialData = async (
  group: ExpenseGroup,
  transactions: Transaction[],
  settlements: SettlementRecord[]
): Promise<boolean> => {
  const db = getFirestoreDb();
  if (!db || !group.id) return false;

  try {
    const batch = writeBatch(db);

    // 1. Group doc
    const groupRef = doc(db, 'groups', group.id);
    batch.set(groupRef, sanitizeForFirestore(group), { merge: true });

    // 2. Transactions
    transactions.forEach((tx) => {
      const txRef = doc(db, 'groups', group.id, 'transactions', tx.id);
      batch.set(txRef, sanitizeForFirestore(tx), { merge: true });
    });

    // 3. Settlements
    settlements.forEach((st) => {
      const stRef = doc(db, 'groups', group.id, 'settlements', st.id);
      batch.set(stRef, sanitizeForFirestore(st), { merge: true });
    });

    await batch.commit();
    return true;
  } catch (error) {
    console.warn('Could not sync initial data to cloud:', error);
    return false;
  }
};

/**
 * Find group across Firestore by invite code
 */
export const cloudFindGroupByInviteCode = async (inviteCode: string): Promise<ExpenseGroup | null> => {
  const db = getFirestoreDb();
  if (!db || !inviteCode) return null;

  try {
    const q = query(
      collection(db, 'groups'),
      where('inviteCode', '==', inviteCode.trim().toUpperCase())
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const docSnap = snap.docs[0];
      return { ...(docSnap.data() as ExpenseGroup), id: docSnap.id };
    }
  } catch (error) {
    console.warn('Could not find group by invite code:', error);
  }
  return null;
};

/**
 * Save user profile to Cloud
 */
export const cloudSaveUserProfile = async (user: UserProfile): Promise<void> => {
  const db = getFirestoreDb();
  if (!db || !user.uid) return;

  try {
    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, sanitizeForFirestore(user), { merge: true });
  } catch (error) {
    console.warn('Could not save user profile to cloud:', error);
  }
};

/**
 * Real-time listener for all user profiles on Cloud
 */
export const subscribeToCloudUsers = (
  onUpdate: (usersMap: Record<string, UserProfile>) => void
): Unsubscribe | null => {
  const db = getFirestoreDb();
  if (!db) return null;

  try {
    return onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const map: Record<string, UserProfile> = {};
        snapshot.forEach((docSnap) => {
          map[docSnap.id] = docSnap.data() as UserProfile;
        });
        onUpdate(map);
      },
      (error) => {
        console.warn('Cloud users listener error:', error);
      }
    );
  } catch (error) {
    console.warn('Could not subscribe to cloud users:', error);
    return null;
  }
};

