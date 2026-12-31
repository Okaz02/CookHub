import { useEffect, useEffectEvent, useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { recognizeIngredient, type EditableRecipe } from "../../lib/api-recipe";
import { MAX_NAME_LENGTH } from "../../lib/form-schemas";
import { useAuth } from "../../context/AuthContext";
import { InputBox } from "../ui/InputBox";
import { RegisteredNameMark } from "./RegisteredNameMark";

const RECOGNITION_DELAY_MS = 250;

type EditableIngredient = EditableRecipe["ingredients"][number];

type Props = {
  ingredient: EditableIngredient;
  onChange: (ingredient: EditableIngredient) => void;
  style: StyleProp<ViewStyle>;
};

export function IngredientNameInput({ ingredient, onChange, style }: Props) {
  const accessToken = useAuth().accessToken!;
  // Loaded names come with their answer, so only typed ones are looked up.
  const [typedName, setTypedName] = useState("");
  const markAsRegistered = useEffectEvent(() => onChange({ ...ingredient, registered: true }));

  useEffect(() => {
    if (!typedName) return;
    let isCancelled = false;
    const lookupTimer = setTimeout(() => {
      recognizeIngredient(typedName, accessToken)
        .then(({ registered }) => {
          if (registered && !isCancelled) markAsRegistered();
        })
        .catch((error: unknown) => console.warn("材料名を調べられませんでした。", error));
    }, RECOGNITION_DELAY_MS);
    return () => {
      isCancelled = true;
      clearTimeout(lookupTimer);
    };
  }, [typedName, accessToken]);

  function changeName(name: string) {
    const isSameName = name.trim() === ingredient.name.trim();
    onChange({ ...ingredient, name, registered: isSameName && ingredient.registered });
    setTypedName(name.trim());
  }

  return (
    <InputBox
      style={style}
      value={ingredient.name}
      onChangeText={changeName}
      placeholder="材料名"
      maxLength={MAX_NAME_LENGTH}
      trailing={ingredient.name.trim() ? <RegisteredNameMark isRegistered={ingredient.registered} /> : null}
    />
  );
}
