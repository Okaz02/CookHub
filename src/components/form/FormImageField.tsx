import type { ComponentProps } from "react";
import { ImageField } from "./ImageField";
import { useFormField } from "./useFormField";

type Props = Omit<ComponentProps<typeof ImageField>, "imageUrl" | "onChangeImageUrl"> & {
  name: string;
};

// An ImageField that fills in one image-URL field of the form around it.
export function FormImageField({ name, ...imageFieldProps }: Props) {
  const { fieldValue: imageUrl, changeFieldValue: changeImageUrl } = useFormField<string | null>(name);
  return <ImageField imageUrl={imageUrl} onChangeImageUrl={changeImageUrl} {...imageFieldProps} />;
}
