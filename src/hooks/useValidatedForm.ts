import { useForm, useWatch, type DefaultValues, type FieldErrors, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import type * as v from "valibot";
import { checkFormWith, notifyFirstFormError } from "../lib/form-validation";

// The problems found in a form, by field.
export type FormErrors<FormValues extends FieldValues> = FieldErrors<FormValues>;

type Options = {
  // submit: fields are first checked when the form is sent. touched: also when a field is left.
  checkWhen?: "submit" | "touched";
};

// A form whose values are checked with a valibot schema; problems are shown as a notification.
// react-hook-form's own names stay in here and in components/form.
export function useValidatedForm<FormValues extends FieldValues>(
  schema: v.GenericSchema<FieldValues>,
  initialValues: FormValues,
  { checkWhen = "submit" }: Options = {}
) {
  const form = useForm<FormValues>({
    mode: checkWhen === "touched" ? "onTouched" : "onSubmit",
    resolver: checkFormWith<FormValues>(schema),
    defaultValues: initialValues as DefaultValues<FormValues>,
  });

  // Returns the press handler that checks the form and, when it passes, saves its values.
  function submitWith(
    saveValues: (formValues: FormValues) => Promise<void> | void,
    showFormErrors: (formErrors: FormErrors<FormValues>) => void = notifyFirstFormError
  ) {
    return form.handleSubmit(saveValues, showFormErrors);
  }

  return { ...form, isSubmitting: form.formState.isSubmitting, submitWith };
}

// The current value of one field, re-rendering when it changes: e.g. a character count.
export function useCurrentFormValue<FormValues extends FieldValues, FieldName extends Path<FormValues>>(form: UseFormReturn<FormValues>, fieldName: FieldName) {
  return useWatch({ control: form.control, name: fieldName });
}
