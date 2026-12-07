import { db } from './index.ts';
import { users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
        },
      })
      .returning();

    return result[0];
  } catch (error: any) {
    const pgCode = error?.code || error?.cause?.code;
    if (pgCode === '42P01') {
      return null;
    }
    console.error('Failed to synchronize user record:', error);
    throw new Error('Failed to synchronize user profile.', { cause: error });
  }
}
