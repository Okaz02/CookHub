import type { ReactNode } from "react";
import { FormProvider, type FieldValues, type UseFormReturn } from "react-hook-form";

type Props<FormValues extends FieldValues> = {
  form: UseFormReturn<FormValues>;
  children: ReactNode;
};

export function FormScope<FormValues extends FieldValues>({ form, children }: Props<FormValues>) {
  return <FormProvider {...form}>{children}</FormProvider>;
}
