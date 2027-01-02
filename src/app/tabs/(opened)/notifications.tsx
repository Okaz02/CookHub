import { useCallback, useState, type ReactElement } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter, type Href } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize, radii, spacing } from "@/theme";
import { useAuth } from "@/context/AuthContext";
import { useNewNotificationCount } from "@/context/NewNotificationCountContext";
import type { ListRange } from "@/lib/api";
import { formatRelativeTime } from "@/lib/api-recipe";
import type { Notification, NotificationList, Reaction } from "@/lib/api-schema";
import { fetchNotifications } from "@/lib/api-user";
import { usePagedRequest } from "@/hooks/usePagedRequest";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { rowsOrEmptyState } from "@/components/ui/EmptyState";
import type { IconName } from "@/components/ui/icons";
import { ListRow } from "@/components/ui/ListRow";
import { Screen } from "@/components/ui/Screen";
import { Section } from "@/components/ui/Section";
import { Text } from "@/components/ui/Text";

const LIST_CHOICES: { key: NotificationList; label: string }[] = [
  { key: "for_you", label: "あなた宛て" },
  { key: "reactions", label: "みんなの反応" },
];
const WAITING_SHOWN_AT_FIRST = 3;

export default function Notifications() {
  const accessToken = useAuth().accessToken!;
  const { newCount, clearNewCount } = useNewNotificationCount();
  const [shownList, setShownList] = useState<NotificationList>("for_you");
  const [areAllWaitingShown, setAreAllWaitingShown] = useState(false);

  const fetchShownNotifications = useCallback(
    async (range: ListRange<NotificationList>) => {
      const notifications = await fetchNotifications(range, accessToken);
      if (!range.list) clearNewCount();
      return notifications;
    },
    [accessToken, clearNewCount]
  );
  const { data: notifications, isLoading, reload, nextPartOf } = usePagedRequest(fetchShownNotifications, "通知を読み込めませんでした。");

  const hasLoaded = notifications !== null;
  useFocusEffect(
    useCallback(() => {
      if (newCount > 0 && hasLoaded) reload();
    }, [newCount, hasLoaded, reload])
  );

  let shownRows: ReactElement[] = [];
  if (notifications && shownList === "for_you") {
    shownRows = rowsOrEmptyState(
      notificationRows(notifications.for_you, areAllWaitingShown ? null : () => setAreAllWaitingShown(true)),
      "notifications-none",
      "まだ通知はありません"
    );
  } else if (notifications) {
    shownRows = rowsOrEmptyState(
      notifications.reactions.map((reaction) => <ReactionRow key={reaction.id} reaction={reaction} />),
      "favorite-border",
      "まだ反応はありません"
    );
  }

  return (
    <Screen preset="list" rows={shownRows} nextPart={nextPartOf(shownList)}>
      <ChoiceGroup variant="tabs" options={LIST_CHOICES} selectedKey={shownList} onSelect={setShownList} />
      {isLoading && <ActivityIndicator color={colors.roastedBean} />}
    </Screen>
  );
}

function notificationRows(notifications: Notification[], showAllWaiting: (() => void) | null): ReactElement[] {
  const toRow = (notification: Notification) => <NotificationRow key={notification.id} notification={notification} />;
  const waitingRows = notifications.filter((notification) => notification.needs_answer).map(toRow);
  const otherRows = notifications.filter((notification) => !notification.needs_answer).map(toRow);
  if (waitingRows.length === 0) return otherRows;

  const rows = [<Section key="waiting" title="返事待ちの提案" />];
  if (showAllWaiting && waitingRows.length > WAITING_SHOWN_AT_FIRST) {
    rows.push(...waitingRows.slice(0, WAITING_SHOWN_AT_FIRST), <Button key="all-waiting" label="すべて見る" variant="text" onPress={showAllWaiting} />);
  } else {
    rows.push(...waitingRows);
  }
  if (otherRows.length > 0) rows.push(<Section key="others" title="ほかの通知" />, ...otherRows);
  return rows;
}

function whatHappened(notification: Notification): string {
  const actor = `${notification.actor.username}さん`;
  switch (notification.kind) {
    case "propose":
      return `${actor}から「${notification.pull_request.target_title ?? "非公開のレシピ"}」へ`;
    case "comment":
      return `${actor}のコメント`;
    case "merge":
      return `${actor}が取り込みました`;
    case "close":
      return `${actor}が見送りました`;
    case "add_member":
      return `${actor}が、${notification.role === "editor" ? "一緒に作る人" : "見られる人"}に追加しました`;
    case "cook":
      return `${actor}が作りました`;
  }
}

function pageAbout(notification: Notification): Href {
  switch (notification.kind) {
    case "cook":
      return { pathname: "/tabs/recipe/[id]", params: { id: notification.recipe.id, tab: "cookingReports" } };
    case "add_member":
      return `/tabs/recipe/${notification.recipe.id}`;
    default:
      return `/tabs/recipe/proposal/${notification.pull_request.id}`;
  }
}

function NotificationRow({ notification }: { notification: Notification }) {
  const router = useRouter();
  const { title } = "recipe" in notification ? notification.recipe : notification.pull_request;
  return (
    <ListRow
      leading={
        <View>
          <Avatar user={notification.actor} />
          {notification.is_unread && <View style={styles.unreadMark} accessibilityRole="image" accessibilityLabel="未読" />}
        </View>
      }
      onPress={() => router.push(pageAbout(notification))}
    >
      <Text preset="itemTitle" numberOfLines={2}>
        {title}
      </Text>
      {"comment" in notification && notification.comment !== null && (
        <Text preset="body" numberOfLines={2}>
          {notification.comment}
        </Text>
      )}
      <Text preset="meta" numberOfLines={2}>
        {whatHappened(notification)} ・ {formatRelativeTime(notification.happened_at)}
      </Text>
    </ListRow>
  );
}

const REACTION_ICON: Record<Reaction["kind"], { name: IconName; label: string }> = {
  star: { name: "favorite-border", label: "いいね" },
  arrange: { name: "fork-right", label: "アレンジ" },
  follow: { name: "group", label: "フォロー" },
};

function ReactionRow({ reaction }: { reaction: Reaction }) {
  const router = useRouter();
  const { username: ownName } = useAuth().account!;
  const { kind, people_count: peopleCount, latest_person: latestPerson, recipe } = reaction;
  const icon = REACTION_ICON[kind];
  const people = peopleCount > 1 ? `${latestPerson.username}さん、ほか${peopleCount - 1}人` : `${latestPerson.username}さん`;
  const page: Href = recipe
    ? { pathname: "/tabs/recipe/[id]", params: { id: recipe.id, ...(kind === "arrange" && { tab: "arrangements" }) } }
    : { pathname: "/tabs/user/[username]/followers", params: { username: ownName } };
  return (
    <ListRow
      leading={<MaterialIcons name={icon.name} size={iconSize.md} color={colors.mutedForest} accessibilityLabel={icon.label} />}
      onPress={() => router.push(page)}
    >
      <Text preset="itemTitle" numberOfLines={2}>
        {recipe ? recipe.title : "フォロワー"}
      </Text>
      <Text preset="meta" numberOfLines={2}>
        {kind === "arrange" ? `${people}がアレンジ` : people} ・ {formatRelativeTime(reaction.happened_at)}
      </Text>
    </ListRow>
  );
}

const styles = StyleSheet.create({
  unreadMark: {
    position: "absolute",
    top: -spacing.xs,
    right: -spacing.xs,
    width: spacing.md,
    height: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.surfaceContainerLow,
    backgroundColor: colors.error,
  },
});
