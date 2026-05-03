import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import { UserWithCheckin, fetchAllUsers, fetchUser } from "../libs/db/user";
import { fetchCheckins } from "../libs/db/checkin";
import { authMiddleware } from "../libs/token";
import {
  fetchFriendIds,
  fetchFriendshipStatus,
  sendFriendRequest,
} from "../libs/db/friend";
import {
  Bindings,
  getIP,
  getNow,
  isInternalIP,
  screenNameRegexStr,
} from "../libs/utils";

const app = new Hono<{
  Bindings: Bindings;
  Variables: {
    userId: string | null;
  };
}>();

const getParamSchema = z.object({
  atScreenName: z.string().regex(new RegExp(`^@${screenNameRegexStr}$`)),
});

const isVisible = (
  visibility: string,
  ip: string,
  authorized: boolean,
  friend: boolean
) => {
  const isInternal = isInternalIP(ip);
  return (
    authorized ||
    visibility === "public" ||
    (isInternal && visibility === "internal") ||
    (friend && visibility === "friends")
  );
};

const hidePrivateFields = (user: UserWithCheckin) => ({
  ...user,
  message: "",
  displaysPast: false,
  latestLocationId: null,
  isVisible: false,
});

type ListedUser =
  | ReturnType<typeof hidePrivateFields>
  | (UserWithCheckin & { isVisible: boolean });

app.get("/", authMiddleware(false, "cookie"), async (c) => {
  const viewerId = c.get("userId");
  const { year, month, day, hours } = getNow();
  const results = await fetchAllUsers(c.env.DB, {
    year,
    month,
    day,
    hours,
  });

  const ip = getIP(c);
  const friendIds = viewerId
    ? await fetchFriendIds(viewerId, c.env.DB)
    : new Set<string>();

  const users: Record<string, ListedUser> = {};
  for (const result of results) {
    const visible = isVisible(
      result.visibility,
      ip,
      viewerId === result.id,
      friendIds.has(result.id)
    );
    if (!visible && (!viewerId || result.visibility !== "friends")) {
      continue;
    }
    const user = visible
      ? { ...result, isVisible: true }
      : hidePrivateFields(result);
    if (
      !users[user.id]?.latestLocationId ||
      users[user.id].latestLocationId === "others"
    ) {
      users[user.id] = user;
    }
  }
  return c.json(Object.values(users));
});

app.post(
  "/:atScreenName/friend-request",
  authMiddleware(true, "cookie"),
  zValidator("param", getParamSchema),
  async (c) => {
    const requesterId = c.get("userId");
    const { atScreenName } = c.req.valid("param");
    const screenName = atScreenName.slice(1);
    const user = await fetchUser(
      { type: "screen_name", value: screenName },
      c.env.DB
    );
    if (!user) {
      return c.json({ error: "User not found", type: "USER_NOT_FOUND" }, 404);
    }
    if (!requesterId || requesterId === user.id) {
      return c.json({ error: "Forbidden", type: "FORBIDDEN" }, 403);
    }

    await sendFriendRequest(requesterId, user.id, c.env.DB);
    const friendshipStatus = await fetchFriendshipStatus(
      requesterId,
      user.id,
      c.env.DB
    );
    return c.json({ friendshipStatus });
  }
);

app.get(
  "/:atScreenName",
  authMiddleware(false, "cookie"),
  zValidator("param", getParamSchema),
  async (c) => {
    const userId = c.get("userId");

    // ユーザを検索
    const { atScreenName } = c.req.valid("param");
    const screenName = atScreenName.slice(1);
    const user = await fetchUser(
      { type: "screen_name", value: screenName },
      c.env.DB
    );
    if (!user) {
      return c.json({ error: "User not found", type: "USER_NOT_FOUND" }, 404);
    }

    const friendshipStatus = await fetchFriendshipStatus(
      userId,
      user.id,
      c.env.DB
    );
    const authorized = userId === user.id;
    const visible = isVisible(
      user.visibility,
      getIP(c),
      authorized,
      friendshipStatus === "friend"
    );
    if (!visible && user.visibility === "friends" && userId) {
      return c.json({
        id: user.id,
        screenName: user.screenName,
        name: user.name,
        message: "",
        visibility: user.visibility,
        listed: user.listed,
        displaysPast: false,
        checkins: [],
        isVisible: false,
        friendshipStatus,
      });
    }
    if (!visible) {
      return c.json({ error: "Forbidden", type: "FORBIDDEN" }, 403);
    }

    // チェックインを検索
    const { year, month, day, hours } = getNow();
    const options = user.displaysPast ? {} : { year, month, day, hours };
    const checkins = await fetchCheckins(user.id, options, c.env.DB);
    return c.json({ ...user, checkins, isVisible: true, friendshipStatus });
  }
);

export default app;
