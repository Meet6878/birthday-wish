import "server-only";
// One Mongoose connection per server instance, cached on globalThis so hot
// reloads and serverless warm starts reuse it. A failed attempt is forgotten,
// so the next request tries again.

import mongoose from "mongoose";

const cache = (globalThis.__birthdayWishDb ??= { conn: null, promise: null });

export async function connectDb() {
  if (cache.conn && mongoose.connection.readyState === 1) return cache.conn;
  if (!cache.promise) {
    const uri = (process.env.MONGODB_URI || "").trim();
    if (!uri) throw new Error("db-not-configured");
    cache.promise = mongoose
      .connect(uri, { bufferCommands: false, serverSelectionTimeoutMS: 8000 })
      .catch((error) => {
        cache.promise = null;
        throw error;
      });
  }
  cache.conn = await cache.promise;
  return cache.conn;
}
