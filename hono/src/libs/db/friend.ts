import { D1Database } from "@cloudflare/workers-types";

export type FriendshipStatus =
  | "self"
  | "friend"
  | "request_sent"
  | "request_received"
  | "none";

export interface FriendUser {
  id: string;
  screenName: string;
  name: string;
}

const toFriendUser = (row: {
  id: string;
  screen_name: string;
  name: string;
}): FriendUser => ({
  id: row.id,
  screenName: row.screen_name,
  name: row.name,
});

const orderedPair = (userId: string, friendId: string) =>
  userId < friendId
    ? { userId, friendId }
    : { userId: friendId, friendId: userId };

export const fetchFriendIds = async (userId: string, DB: D1Database) => {
  const { results } = await DB.prepare(
    `
    SELECT friend_id AS id FROM friendship WHERE user_id = ?
    UNION
    SELECT user_id AS id FROM friendship WHERE friend_id = ?
    `
  )
    .bind(userId, userId)
    .all<{ id: string }>();
  return new Set((results ?? []).map((row) => row.id));
};

export const areFriends = async (
  userId: string,
  friendId: string,
  DB: D1Database
) => {
  const pair = orderedPair(userId, friendId);
  const { results } = await DB.prepare(
    "SELECT 1 FROM friendship WHERE user_id = ? AND friend_id = ? LIMIT 1"
  )
    .bind(pair.userId, pair.friendId)
    .all();
  return (results?.length ?? 0) > 0;
};

export const fetchFriendshipStatus = async (
  viewerId: string | null,
  targetId: string,
  DB: D1Database
): Promise<FriendshipStatus> => {
  if (!viewerId) {
    return "none";
  }
  if (viewerId === targetId) {
    return "self";
  }
  if (await areFriends(viewerId, targetId, DB)) {
    return "friend";
  }

  const { results } = await DB.prepare(
    `
    SELECT requester_id, receiver_id
    FROM friend_request
    WHERE (requester_id = ? AND receiver_id = ?)
       OR (requester_id = ? AND receiver_id = ?)
    LIMIT 1
    `
  )
    .bind(viewerId, targetId, targetId, viewerId)
    .all<{ requester_id: string; receiver_id: string }>();
  const request = results?.[0];
  if (!request) {
    return "none";
  }
  return request.requester_id === viewerId
    ? "request_sent"
    : "request_received";
};

export const sendFriendRequest = async (
  requesterId: string,
  receiverId: string,
  DB: D1Database
) => {
  if (
    requesterId === receiverId ||
    (await areFriends(requesterId, receiverId, DB))
  ) {
    return;
  }

  const reverseRequest = await DB.prepare(
    "SELECT 1 FROM friend_request WHERE requester_id = ? AND receiver_id = ? LIMIT 1"
  )
    .bind(receiverId, requesterId)
    .all();
  if ((reverseRequest.results?.length ?? 0) > 0) {
    await acceptFriendRequest(requesterId, receiverId, DB);
    return;
  }

  await DB.prepare(
    "INSERT OR IGNORE INTO friend_request (requester_id, receiver_id) VALUES (?, ?)"
  )
    .bind(requesterId, receiverId)
    .run();
};

export const acceptFriendRequest = async (
  receiverId: string,
  requesterId: string,
  DB: D1Database
) => {
  const request = await DB.prepare(
    "SELECT 1 FROM friend_request WHERE requester_id = ? AND receiver_id = ? LIMIT 1"
  )
    .bind(requesterId, receiverId)
    .all();
  if ((request.results?.length ?? 0) === 0) {
    return false;
  }

  const pair = orderedPair(receiverId, requesterId);
  await DB.batch([
    DB.prepare(
      "INSERT OR IGNORE INTO friendship (user_id, friend_id) VALUES (?, ?)"
    ).bind(pair.userId, pair.friendId),
    DB.prepare(
      "DELETE FROM friend_request WHERE (requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)"
    ).bind(requesterId, receiverId, receiverId, requesterId),
  ]);
  return true;
};

export const rejectFriendRequest = async (
  receiverId: string,
  requesterId: string,
  DB: D1Database
) => {
  await DB.prepare(
    "DELETE FROM friend_request WHERE requester_id = ? AND receiver_id = ?"
  )
    .bind(requesterId, receiverId)
    .run();
};

export const removeFriend = async (
  userId: string,
  friendId: string,
  DB: D1Database
) => {
  const pair = orderedPair(userId, friendId);
  await DB.prepare("DELETE FROM friendship WHERE user_id = ? AND friend_id = ?")
    .bind(pair.userId, pair.friendId)
    .run();
};

export const fetchFriendRequests = async (userId: string, DB: D1Database) => {
  const { results } = await DB.prepare(
    `
    SELECT user.id, user.screen_name, user.name
    FROM friend_request
    JOIN user ON user.id = friend_request.requester_id
    WHERE friend_request.receiver_id = ?
    ORDER BY friend_request.created_at DESC
    `
  )
    .bind(userId)
    .all<{ id: string; screen_name: string; name: string }>();
  return (results ?? []).map(toFriendUser);
};

export const fetchFriends = async (userId: string, DB: D1Database) => {
  const { results } = await DB.prepare(
    `
    SELECT user.id, user.screen_name, user.name
    FROM (
      SELECT friend_id AS id FROM friendship WHERE user_id = ?
      UNION
      SELECT user_id AS id FROM friendship WHERE friend_id = ?
    ) friend
    JOIN user ON user.id = friend.id
    ORDER BY user.name ASC, user.screen_name ASC
    `
  )
    .bind(userId, userId)
    .all<{ id: string; screen_name: string; name: string }>();
  return (results ?? []).map(toFriendUser);
};
