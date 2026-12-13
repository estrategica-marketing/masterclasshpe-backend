import { query } from "../db/index.js";

// Cambios de esquema para bases ya instaladas (init-tables borra todo, así que no sirve para actualizarlas).
// Cada sentencia es idempotente: se puede ejecutar varias veces sin efecto.
const CAMBIOS = [
   // Consentimiento de la comunidad de WhatsApp. Los registros anteriores quedan en FALSE: nunca lo aceptaron.
   `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS acepta_whatsapp BOOLEAN NOT NULL DEFAULT FALSE`,
];

export async function migrar() {
   for (const sql of CAMBIOS) await query(sql);
   console.log("\x1b[32m", `Esquema actualizado en ${process.env.PG_DATABASE}@${process.env.PG_HOST}`, "\x1b[0m");
}

if (import.meta.url === `file://${process.argv[1]}`) {
   migrar()
      .then(() => process.exit(0))
      .catch((error) => {
         console.error("\x1b[31m", "Error:", error.cause?.message || error.message, "\x1b[0m");
         process.exit(1);
      });
}
