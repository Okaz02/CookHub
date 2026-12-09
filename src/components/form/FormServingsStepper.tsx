import type { ComponentProps } from "react";
import { ServingsStepper } from "./ServingsStepper";
import { useFormField } from "./useFormField";

type Props = Omit<ComponentProps<typeof ServingsStepper>, "servings" | "onChangeServings"> & {
  name: string;
};

// A ServingsStepper that fills in one number-of-people field of the form around it.
export function FormServingsStepper({ name, ...stepperProps }: Props) {
  const { fieldValue: servings, changeFieldValue: changeServings } = useFormField<number | null>(name);
  return <ServingsStepper servings={servings} onChangeServings={changeServings} {...stepperProps} />;
}
