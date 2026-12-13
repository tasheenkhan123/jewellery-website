// Runtime checks for the Prisma enums. TypeScript types vanish at runtime,
// so anything that arrives as a plain string (form fields, URL params) must be
// checked before it is passed to Prisma as an enum value.

/** True if `value` is one of the values of a Prisma enum object (e.g. `Category`). */
export function isEnumValue<E extends Record<string, string>>(
  enumObject: E,
  value: unknown
): value is E[keyof E] {
  return typeof value === "string" && (Object.values(enumObject) as string[]).includes(value);
}
