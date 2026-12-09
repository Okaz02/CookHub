import type { ComponentProps } from "react";
import { TagInput } from "./TagInput";
import { useFormField } from "./useFormField";

type Props = Omit<ComponentProps<typeof TagInput>, "selectedTags" | "onChangeTags"> & {
  name: string;
};

// A TagInput that fills in one list-of-tags field of the form around it.
export function FormTagInput({ name, ...tagInputProps }: Props) {
  const { fieldValue: selectedTags, changeFieldValue: changeTags } = useFormField<string[]>(name);
  return <TagInput selectedTags={selectedTags} onChangeTags={changeTags} {...tagInputProps} />;
}
