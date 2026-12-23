const Database = require("better-sqlite3");
const db = new Database("local.db");
const user = db.prepare("SELECT * FROM user WHERE username = ?").get("ibukun");
console.log("User found:", !!user);
const accounts = db.prepare("SELECT * FROM account WHERE user_id = ?").all(user.id);
console.log("Accounts count:", accounts.length);
if (accounts.length > 0) {
  const acc = accounts[0];
  console.log("password type:", typeof acc.password);
  console.log("password value:", JSON.stringify(acc.password));
  console.log("password length:", acc.password ? acc.password.length : "null");
  if (acc.password) {
    console.log("first 10 chars:", acc.password.substring(0, 10));
    console.log("has colon:", acc.password.includes(":"));
    const parts = acc.password.split(":");
    console.log("split parts:", parts.length);
    console.log("salt length:", parts[0] ? parts[0].length : "null");
    console.log("key length:", parts[1] ? parts[1].length : "null");
  }
}
db.close();
