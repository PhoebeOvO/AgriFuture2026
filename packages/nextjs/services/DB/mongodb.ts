import { Db, MongoClient } from "mongodb";

type GlobalMongo = typeof globalThis & { _mongoClientPromise?: Promise<MongoClient> };

function getUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error('Missing environment variable MONGODB_URI (e.g. mongodb://localhost:27017 or Atlas SRV string)');
  }
  return uri;
}

/**
 * Returns a singleton MongoClient (cached on `globalThis` for dev HMR and serverless reuse).
 * Use only from server code: Route Handlers, Server Actions, etc. — not from client components.
 */
export function getMongoClient(): Promise<MongoClient> {
  const uri = getUri();
  const g = globalThis as GlobalMongo;
  let promise = g._mongoClientPromise;
  if (!promise) {
    promise = new MongoClient(uri).connect();
    g._mongoClientPromise = promise;
  }
  return promise;
}

/**
 * Returns a handle to a database. Pass `dbName` or set `MONGODB_DB` in the environment.
 */
export async function getMongoDb(dbName?: string): Promise<Db> {
  const client = await getMongoClient();
  const name = dbName?.trim() || process.env.MONGODB_DB?.trim();
  if (!name) {
    throw new Error("Provide dbName to getMongoDb() or set MONGODB_DB in the environment");
  }
  return client.db(name);
}
