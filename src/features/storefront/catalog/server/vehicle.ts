import "server-only";

import { cookies } from "next/headers";
import { z } from "zod";

import type { VehicleSelection } from "./queries";

export const VEHICLE_COOKIE = "md_vehicle";

/** The shopper's selected vehicle ("Shopping for: 2017 Toyota Corolla"), if any. */
export async function getSelectedVehicle(): Promise<VehicleSelection | null> {
  const raw = (await cookies()).get(VEHICLE_COOKIE)?.value;
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<VehicleSelection>;
    if (typeof v.makeId !== "string" || !z.uuid().safeParse(v.makeId).success || typeof v.label !== "string") {
      return null;
    }
    const modelId = typeof v.modelId === "string" && z.uuid().safeParse(v.modelId).success ? v.modelId : null;
    return {
      makeId: v.makeId,
      modelId,
      year: typeof v.year === "number" && Number.isInteger(v.year) ? v.year : null,
      label: v.label.slice(0, 80),
    };
  } catch {
    return null;
  }
}
