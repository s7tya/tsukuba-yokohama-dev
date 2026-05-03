import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { v4 as uuidv4 } from "uuid";

import { fetchUser, updateUser } from "../libs/db/user";
import {
  acceptFriendRequest,
  fetchFriendRequests,
  fetchFriends,
  rejectFriendRequest,
  removeFriend,
} from "../libs/db/friend";
import {
  authMiddleware,
  getIdToken,
  hashToken,
  setCookieToken,
} from "../libs/token";
import { Bindings, screenNameRegexStr } from "../libs/utils";

// 認証が必要なエンドポイント
export const usersMeProtected = new Hono<{
  Bindings: Bindings;
  Variables: {
    userId: string;
  };
}>();

// ユーザ情報を取得
usersMeProtected.get("/", authMiddleware(true, "cookie"), async (c) => {
  const userId = c.get("userId");
  const user = await fetchUser({ type: "id", value: userId }, c.env.DB);
  if (!user) {
    return c.json({ error: "User not found", type: "USER_NOT_FOUND" }, 404);
  }
  return c.json(user);
});

// ユーザ情報を更新
const patchParamSchema = z.object({
  screenName: z
    .string()
    .regex(new RegExp(`^${screenNameRegexStr}$`))
    .optional(),
  name: z.string().optional(),
  message: z.string().optional(),
  visibility: z.enum(["public", "private", "internal", "friends"]).optional(),
  listed: z.boolean().optional(),
  displaysPast: z.boolean().optional(),
});

const userIdParamSchema = z.object({
  userId: z.string().uuid(),
});

usersMeProtected.patch(
  "/",
  authMiddleware(true, "cookie"),
  zValidator("json", patchParamSchema),
  async (c) => {
    const id = c.get("userId");
    const { screenName, name, message, visibility, listed, displaysPast } =
      c.req.valid("json");

    // ID の重複をチェック
    if (screenName) {
      const user = await fetchUser(
        { type: "screen_name", value: screenName },
        c.env.DB
      );
      if (user && user.id !== id) {
        return c.json(
          { error: "The specified ID already used", type: "ID_ALREADY_USED" },
          400
        );
      }
    }

    await updateUser(
      id,
      { screenName, name, message, visibility, listed, displaysPast },
      c.env.DB
    );
    return c.json({
      id,
      screenName,
      name,
      message,
      visibility,
      listed,
      displaysPast,
    });
  }
);

// トークン再発行
usersMeProtected.get("/token", authMiddleware(true, "cookie"), async (c) => {
  const userId = c.get("userId");
  const token = uuidv4();
  const hashedToken = hashToken(token);
  await updateUser(userId, { hashedToken }, c.env.DB);

  const newIdToken = getIdToken(userId, token);
  setCookieToken(c, newIdToken);
  return c.text(newIdToken);
});

usersMeProtected.get("/friends", authMiddleware(true, "cookie"), async (c) => {
  const userId = c.get("userId");
  const [requests, friends] = await Promise.all([
    fetchFriendRequests(userId, c.env.DB),
    fetchFriends(userId, c.env.DB),
  ]);
  return c.json({ requests, friends });
});

usersMeProtected.post(
  "/friend-requests/:userId/accept",
  authMiddleware(true, "cookie"),
  zValidator("param", userIdParamSchema),
  async (c) => {
    const receiverId = c.get("userId");
    const { userId } = c.req.valid("param");
    const accepted = await acceptFriendRequest(receiverId, userId, c.env.DB);
    if (!accepted) {
      return c.json(
        { error: "Friend request not found", type: "FRIEND_REQUEST_NOT_FOUND" },
        404
      );
    }
    return c.json({ ok: true });
  }
);

usersMeProtected.delete(
  "/friend-requests/:userId",
  authMiddleware(true, "cookie"),
  zValidator("param", userIdParamSchema),
  async (c) => {
    const receiverId = c.get("userId");
    const { userId } = c.req.valid("param");
    await rejectFriendRequest(receiverId, userId, c.env.DB);
    return c.json({ ok: true });
  }
);

usersMeProtected.delete(
  "/friends/:userId",
  authMiddleware(true, "cookie"),
  zValidator("param", userIdParamSchema),
  async (c) => {
    const myUserId = c.get("userId");
    const { userId } = c.req.valid("param");
    await removeFriend(myUserId, userId, c.env.DB);
    return c.json({ ok: true });
  }
);
