import { valibotResolver } from "@hookform/resolvers/valibot";
import type { FieldErrors, FieldValues, Resolver } from "react-hook-form";
import { toast } from "sonner-native";
import type * as v from "valibot";

// Checks a form with a schema but hands the submit handler the values as typed: the schema's
// trim only decides whether a field is filled, and fields the schema does not list still arrive.
export function checkFormWith<FormValues extends FieldValues>(schema: v.GenericSchema<FieldValues>): Resolver<FormValues> {
  return valibotResolver(schema, undefined, { raw: true }) as unknown as Resolver<FormValues>;
}

// Shows the first problem as a notification, in the order the schema declares its fields.
export function notifyFirstFormError(formErrors: FieldErrors) {
  const firstMessage = Object.values(formErrors).find((fieldError) => typeof fieldError?.message === "string")?.message;
  if (typeof firstMessage === "string") toast.error(firstMessage);
}
