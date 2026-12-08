import { PLACEHOLDER_IMAGE, RemoteImage } from "./RemoteImage";

type Props = {
  user: { username: string; avatar_url: string | null };
  size?: number;
};

export function Avatar({ user, size = 32 }: Props) {
  return (
    <RemoteImage
      uri={user.avatar_url}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      placeholder={PLACEHOLDER_IMAGE.avatar}
    />
  );
}
