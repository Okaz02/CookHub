import type { ComponentProps } from "react";
import type MaterialIcons from "@expo/vector-icons/MaterialIcons";

export type IconName = ComponentProps<typeof MaterialIcons>["name"];
