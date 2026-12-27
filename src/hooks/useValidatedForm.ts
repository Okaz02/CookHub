import { valibotResolver } from "@hookform/resolvers/valibot";
import { useForm, useFormState, type DefaultValues, type FieldErrors, type FieldValues, type Resolver } from "react-hook-form";
import { toast } from "sonner-native";
import type * as v from "valibot";

type Options<FormValues> = {
  mode?: "onTouched";
  loadedValues?: FormValues | null;
};

// Errors arrive in the order the schema declares its fields.
function notifyFirstFormError(formErrors: FieldErrors) {
  const firstMessage = Object.values(formErrors).find((fieldError) => typeof fieldError?.message === "string")?.message;
  if (typeof firstMessage === "string") toast.error(firstMessage);
}

export function useValidatedForm<FormValues extends FieldValues>(
  schema: v.GenericSchema<FieldValues>,
  initialValues: FormValues,
  { mode, loadedValues }: Options<FormValues> = {}
) {
  const form = useForm<FormValues>({
    mode,
    // Raw values: the schema's trim only decides whether a field is filled, and fields it does not list still arrive.
    resolver: valibotResolver(schema, undefined, { raw: true }) as unknown as Resolver<FormValues>,
    defaultValues: initialValues as DefaultValues<FormValues>,
    values: loadedValues ?? undefined,
    resetOptions: { keepDirtyValues: true },
  });

  const { isSubmitting } = useFormState({ control: form.control });

  function submitWith(saveValues: (formValues: FormValues) => Promise<void> | void) {
    return form.handleSubmit(saveValues, notifyFirstFormError);
  }

  return { ...form, isSubmitting, submitWith };
}
