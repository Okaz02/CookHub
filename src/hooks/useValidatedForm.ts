import { useEffect, useRef } from "react";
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
  // An error about a whole list is under root.
  const firstMessage = Object.values(formErrors)
    .map((fieldError) => fieldError?.message ?? (fieldError as { root?: { message?: unknown } } | undefined)?.root?.message)
    .find((message) => typeof message === "string");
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
  });

  const { control, getValues, reset } = form;
  const { isSubmitting } = useFormState({ control });
  const uneditedValues = useRef(initialValues);

  useEffect(() => {
    if (!loadedValues) return;
    const editedValues = Object.fromEntries(
      Object.entries(getValues()).filter(([name, value]) => JSON.stringify(value) !== JSON.stringify(uneditedValues.current[name]))
    );
    uneditedValues.current = loadedValues;
    reset({ ...loadedValues, ...editedValues });
  }, [loadedValues, getValues, reset]);

  function submitWith(saveValues: (formValues: FormValues) => Promise<void> | void) {
    return form.handleSubmit(saveValues, notifyFirstFormError);
  }

  return { ...form, isSubmitting, submitWith };
}
