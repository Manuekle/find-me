#!/usr/bin/env node
// Genera claves VAPID para web push y las escribe en .env.local.
// Sin cuentas externas: la entrega la hacen los push services del navegador.
import webpush from "web-push";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const path = new URL("../.env.local", import.meta.url);
if (!existsSync(path)) {
  console.error("No existe .env.local. Copia .env.example primero.");
  process.exit(1);
}

const keys = webpush.generateVAPIDKeys();
let text = readFileSync(path, "utf8");
const set = (name, value) => {
  const re = new RegExp(`^${name}=.*$`, "m");
  text = re.test(text) ? text.replace(re, `${name}=${value}`) : `${text.trimEnd()}\n${name}=${value}`;
};
set("VAPID_PUBLIC_KEY", keys.publicKey);
set("VAPID_PRIVATE_KEY", keys.privateKey);
set("NEXT_PUBLIC_VAPID_PUBLIC_KEY", keys.publicKey);
writeFileSync(path, text);
console.log("Claves VAPID generadas y escritas en .env.local");
