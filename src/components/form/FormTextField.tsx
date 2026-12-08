import type { ComponentProps } from "react";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { TextField } from "../ui/TextField";

type Props<T extends FieldValues, TOutput> = Omit<
  ComponentProps<typeof TextField>,
  "value" | "onChangeText" | "onBlur" | "error"
> & {
  control: Control<T, unknown, TOutput>;
  name: Path<T>;
};

export function FormTextField<T extends FieldValues, TOutput = T>({ control, name, ...textFieldProps }: Props<T, TOutput>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { ref, value, onChange, onBlur }, fieldState: { error } }) => (
        <TextField
          ref={ref}
          value={value}
          onChangeText={onChange}
          onBlur={onBlur}
          hasError={!!error}
          {...textFieldProps}
        />
      )}
    />
  );
}
