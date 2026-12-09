import type { ComponentProps } from "react";
import { TextField } from "../ui/TextField";
import { useFormField } from "./useFormField";

type Props = Omit<ComponentProps<typeof TextField>, "value" | "onChangeText" | "onBlur" | "hasError"> & {
  name: string;
};

// A TextField that fills in one text field of the form around it.
export function FormTextField({ name, ...textFieldProps }: Props) {
  const { fieldValue, changeFieldValue, markFieldTouched, fieldRef, hasError } = useFormField<string>(name);
  return <TextField ref={fieldRef} value={fieldValue} onChangeText={changeFieldValue} onBlur={markFieldTouched} hasError={hasError} {...textFieldProps} />;
}
