import { useController } from "react-hook-form";
import { InputBox, type InputBoxProps } from "./InputBox";

type Props = Omit<InputBoxProps, "ref" | "leading" | "trailing" | "hasError" | "inputStyle" | "value" | "onChangeText" | "onBlur"> & {
  name: string;
};

export function TextField({ name, ...inputBoxProps }: Props) {
  const {
    field: { ref, value, onChange, onBlur },
    fieldState: { error },
  } = useController<Record<string, string>>({ name });
  return <InputBox ref={ref} value={value} onChangeText={onChange} onBlur={onBlur} hasError={!!error} {...inputBoxProps} />;
}
