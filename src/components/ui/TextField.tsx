import { useController } from "react-hook-form";
import { InputBox, type InputBoxProps } from "./InputBox";

type Props = Omit<InputBoxProps, "ref" | "value" | "onChangeText" | "onBlur" | "hasError"> & {
  name: string;
};

// A TextInput with the app's look and placeholder colour; every other prop passes straight through.
export function TextField({ name, ...inputBoxProps }: Props) {
  const {
    field: { ref, value, onChange, onBlur },
    fieldState: { error },
  } = useController<Record<string, string>>({ name });
  return <InputBox ref={ref} value={value} onChangeText={onChange} onBlur={onBlur} hasError={!!error} {...inputBoxProps} />;
}
