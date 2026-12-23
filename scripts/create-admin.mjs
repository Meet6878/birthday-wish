// npm run create-admin: creates the one admin user, or resets the password.
// Asks for the email and the password in the terminal (the password is never
// shown, never printed and never stored anywhere but as a scrypt hash in
// MongoDB). Resetting signs out every device. Needs MONGODB_URI (.env.local).

import readline from "node:readline";
import mongoose from "mongoose";
import { hashPassword } from "../src/lib/password.js";

const MIN = 10;
const MAX = 256;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (answer) => (rl.close(), resolve(answer.trim()))));
}

/** Reads a line without echoing it. Ctrl+C stops the script. */
function askHidden(question) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === "\u0003") {
          stdout.write("\n");
          process.exit(130);
        }
        if (char === "\r" || char === "\n" || char === "\u0004") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener("data", onData);
          stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else if (char >= " ") value += char;
      }
    };
    stdin.on("data", onData);
  });
}

const mask = (email) => {
  const [user, domain] = email.split("@");
  return `${user.slice(0, 1)}•••@${domain}`;
};

async function main() {
  if (!process.stdin.isTTY) {
    console.error("Run this in a terminal: it asks for the password without showing it.");
    process.exit(1);
  }
  const uri = (process.env.MONGODB_URI || "").trim();
  if (!uri) {
    console.error("MONGODB_URI is missing. Add it to .env.local, then run `npm run check:env`.");
    process.exit(1);
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  const users = mongoose.connection.db.collection("adminusers");
  await users.createIndex({ email: 1 }, { unique: true });

  console.log("\nMidnight to Sunrise: admin user\n");
  let email = "";
  while (!EMAIL.test(email)) {
    email = (await ask("Email: ")).toLowerCase();
    if (!EMAIL.test(email)) console.log("That doesn't look like an email. Try again.");
  }

  const same = await users.findOne({ email });
  const other = same ? null : await users.findOne({});
  if (same) {
    const answer = (await ask("This admin exists. Reset its password? (y/N) ")).toLowerCase();
    if (answer !== "y") return console.log("Nothing changed.");
  } else if (other) {
    console.log(`Another admin exists (${mask(other.email)}). There is only one admin per site.`);
    const answer = (await ask(`Replace it with ${email} and a new password? (y/N) `)).toLowerCase();
    if (answer !== "y") return console.log("Nothing changed.");
  }

  let password = "";
  for (;;) {
    password = await askHidden(`Password (at least ${MIN} characters, not shown): `);
    if (password.length < MIN) {
      console.log(`Too short: use at least ${MIN} characters.`);
      continue;
    }
    if (password.length > MAX) {
      console.log(`Too long: use at most ${MAX} characters.`);
      continue;
    }
    const again = await askHidden("Same password again: ");
    if (again !== password) {
      console.log("The two passwords are different. Try again.");
      continue;
    }
    break;
  }

  const passwordHash = await hashPassword(password);
  password = "";
  const now = new Date();
  if (same || other) {
    await users.updateOne(
      { _id: (same || other)._id },
      { $set: { email, passwordHash, updatedAt: now }, $inc: { sessionVersion: 1 } },
    );
    console.log(same ? "\nPassword reset. Every device was signed out." : "\nAdmin replaced. Every device was signed out.");
  } else {
    await users.insertOne({ email, passwordHash, sessionVersion: 1, createdAt: now, updatedAt: now });
    console.log("\nAdmin created. Sign in at /admin/login.");
  }
}

main()
  .catch((error) => {
    console.error(`\nCould not finish (${error?.name || "error"}). Run \`npm run check:env\` to check the database connection.`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
