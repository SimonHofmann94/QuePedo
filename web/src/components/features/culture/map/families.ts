export type Family = "chili" | "rosa" | "jade" | "cielo" | "maiz" | "jacaranda"

/** Each country's colour family on the culture map (and its polaroid pin). Neighbours never share one. */
export const FAMILY: Record<string, Family> = {
  mx: "chili", gt: "jade", sv: "cielo", hn: "maiz", ni: "jacaranda", cr: "rosa",
  pa: "maiz", cu: "cielo", do: "rosa", pr: "jade", co: "maiz", ve: "rosa",
  ec: "jacaranda", pe: "chili", bo: "jade", cl: "cielo", ar: "jacaranda",
  py: "maiz", uy: "rosa", es: "chili", gq: "jade",
}
