import { ObjectId, type Collection, type WithId } from "mongodb";
import { getMongoDb } from "~~/services/DB/mongodb";
import type { UserRole } from "~~/utils/auth/roles";

/** Stored fields (no `_id` — MongoDB driver types require this for insertOne). */
export type UserDoc = {
  email: string;
  passwordHash: string;
  role: UserRole;
  /** Display name in nav; required for new signups */
  username?: string;
  /** Lowercase, unique; required together with `username` for new signups */
  usernameKey?: string;
  /** Legacy */
  name?: string;
  /** Public URL path e.g. `/api/image/{id}` */
  avatarUrl?: string;
  createdAt: Date;
};

export type UserDocument = WithId<UserDoc>;

export function getUserDisplayName(user: UserDocument): string {
  return user.username ?? user.name ?? user.email.split("@")[0] ?? "User";
}

let indexesEnsured = false;

export async function getUsersCollection(): Promise<Collection<UserDoc>> {
  const db = await getMongoDb();
  const col = db.collection<UserDoc>("users");
  if (!indexesEnsured) {
    await col.createIndex({ email: 1 }, { unique: true });
    await col.createIndex({ usernameKey: 1 }, { unique: true, sparse: true });
    indexesEnsured = true;
  }
  return col;
}

export async function findUserByEmail(email: string): Promise<UserDocument | null> {
  const col = await getUsersCollection();
  return col.findOne({ email });
}

export async function insertUser(doc: UserDoc): Promise<ObjectId> {
  const col = await getUsersCollection();
  const result = await col.insertOne(doc);
  return result.insertedId;
}

export async function findUserById(id: string): Promise<UserDocument | null> {
  let oid: ObjectId;
  try {
    oid = new ObjectId(id);
  } catch {
    return null;
  }
  const col = await getUsersCollection();
  return col.findOne({ _id: oid });
}

export async function updateUserAvatar(userId: string, avatarUrl: string): Promise<boolean> {
  let oid: ObjectId;
  try {
    oid = new ObjectId(userId);
  } catch {
    return false;
  }
  const col = await getUsersCollection();
  const r = await col.updateOne({ _id: oid }, { $set: { avatarUrl } });
  return r.matchedCount > 0;
}
