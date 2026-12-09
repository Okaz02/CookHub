import { useEffect } from "react";
import { useController, useFormContext } from "react-hook-form";

// One field of the form around it (see FormScope), named as its key in the form values.
export function useFormField<FieldValue>(fieldName: string) {
  const { getValues } = useFormContext();
  const { field, fieldState } = useController({ name: fieldName });

  // A context field cannot be type-checked against the form, so a mistyped name is caught here.
  useEffect(() => {
    if (__DEV__ && getValues(fieldName) === undefined) console.warn(`フォームに「${fieldName}」という項目がありません。`);
  }, [fieldName, getValues]);

  return {
    fieldValue: field.value as FieldValue,
    changeFieldValue: field.onChange as (nextValue: FieldValue) => void,
    markFieldTouched: field.onBlur,
    fieldRef: field.ref,
    hasError: !!fieldState.error,
  };
}
