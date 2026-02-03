import type { Preset } from "../types";
import { lenient } from "./lenient";
import { recommended } from "./recommended";
import { strict } from "./strict";

export const presets: Record<string, Preset> = {
  lenient,
  recommended,
  strict,
};

export const presetNames = Object.keys(presets);
