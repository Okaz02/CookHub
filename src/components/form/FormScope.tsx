import type { ReactNode } from "react";
import { FormProvider, type FieldValues, type UseFormReturn } from "react-hook-form";

type Props<FormValues extends FieldValues> = {
  form: UseFormReturn<FormValues>;
  children: ReactNode;
};

// The form that the Form* fields inside fill in, so the fields only need a name.
export function FormScope<FormValues extends FieldValues>({ form, children }: Props<FormValues>) {
  return <FormProvider {...form}>{children}</FormProvider>;
}
