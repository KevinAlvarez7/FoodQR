import Dexie, { type EntityTable } from "dexie";
import type { Stall } from "@/types/stall";

const db = new Dexie("FoodQRDatabase") as Dexie & {
  stalls: EntityTable<Stall, "id">;
};

db.version(1).stores({
  stalls: "id, name, url, isFavorite, createdAt, lastAccessedAt",
});

export { db };
