interface Success<T> {
  type: "success";
  value: T;
}

interface Error {
  type: "error";
  subtype?: string;
}

export type Result<T> = Success<T> | Error;

const success = <T>(value: T): Success<T> => {
  return { type: "success", value };
};

const error = (subtype?: string): Error => {
  return { type: "error", subtype };
};

export interface User {
  id: string;
  screenName: string;
  name: string;
  message: string;
  visibility: "public" | "private" | "internal" | "friends";
  listed: boolean;
  displaysPast: boolean;
}

export type UserWithLatestCheckin = User & {
  latestLocationId: string | null;
  isVisible: boolean;
};

export type UserWithCheckins = User & {
  checkins: Checkin[];
  isVisible: boolean;
  friendshipStatus:
    | "self"
    | "friend"
    | "request_sent"
    | "request_received"
    | "none";
};

export interface FriendUser {
  id: string;
  screenName: string;
  name: string;
}

export interface FriendsData {
  requests: FriendUser[];
  friends: FriendUser[];
}

export interface Checkin {
  year: number;
  month: number;
  day: number;
  hours: number;
  locationId: string;
  count: number;
  updatedAt: string;
}

export const fetchAllUsers = async () => {
  try {
    const response = await fetch("/api/users");
    if (!response.ok) {
      return error();
    }
    return success((await response.json()) as UserWithLatestCheckin[]);
  } catch {
    return error();
  }
};

export const fetchUser = async (screenName: string) => {
  try {
    const response = await fetch(`/api/users/@${screenName}`);
    if (!response.ok) {
      return error();
    }
    return success((await response.json()) as UserWithCheckins);
  } catch {
    return error();
  }
};

export const fetchUserMe = async () => {
  try {
    const response = await fetch("/api/users/me");
    if (!response.ok) {
      return error();
    }
    return success((await response.json()) as User);
  } catch (e) {
    return error();
  }
};

export const createUser = async (screenName: string, name: string) => {
  try {
    const response = await fetch("/api/users/me", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        screenName,
        name,
        message: "",
        visibility: "private",
        listed: false,
        displaysPast: false,
      }),
    });
    if (!response.ok) {
      const result = await response.json();
      if (result.type === "ID_ALREADY_USED") {
        return error("ID_ALREADY_USED");
      }
      return error();
    }
    return success(undefined);
  } catch {
    return error();
  }
};

export const updateUser = async (
  screenName: string,
  name: string,
  message: string,
  visibility: "public" | "private" | "internal" | "friends",
  listed: boolean,
  displaysPast: boolean
) => {
  try {
    const response = await fetch("/api/users/me", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        screenName,
        name,
        message,
        visibility,
        listed,
        displaysPast,
      }),
    });
    if (!response.ok) {
      const result = await response.json();
      if (result.type === "ID_ALREADY_USED") {
        return error("ID_ALREADY_USED");
      }
      return error();
    }
    return success(undefined);
  } catch {
    return error();
  }
};

export const postSignin = async (token: string) => {
  try {
    const response = await fetch("/api/users/me/signin", {
      method: "POST",
      headers: {
        authorization: token,
      },
    });
    if (!response.ok) {
      return error();
    }
    return success((await response.json()) as User);
  } catch {
    return error();
  }
};

export const postSignout = async () => {
  try {
    const response = await fetch("/api/users/me/signout", {
      method: "POST",
    });
    if (!response.ok) {
      return error();
    }
    return success(undefined);
  } catch {
    return error();
  }
};

export const fetchFriendsData = async () => {
  try {
    const response = await fetch("/api/users/me/friends");
    if (!response.ok) {
      return error();
    }
    return success((await response.json()) as FriendsData);
  } catch {
    return error();
  }
};

export const sendFriendRequest = async (screenName: string) => {
  try {
    const response = await fetch(`/api/users/@${screenName}/friend-request`, {
      method: "POST",
    });
    if (!response.ok) {
      return error();
    }
    return success(
      (await response.json()) as {
        friendshipStatus:
          | "self"
          | "friend"
          | "request_sent"
          | "request_received"
          | "none";
      }
    );
  } catch {
    return error();
  }
};

export const acceptFriendRequest = async (userId: string) => {
  try {
    const response = await fetch(
      `/api/users/me/friend-requests/${userId}/accept`,
      { method: "POST" }
    );
    return response.ok ? success(undefined) : error();
  } catch {
    return error();
  }
};

export const rejectFriendRequest = async (userId: string) => {
  try {
    const response = await fetch(`/api/users/me/friend-requests/${userId}`, {
      method: "DELETE",
    });
    return response.ok ? success(undefined) : error();
  } catch {
    return error();
  }
};

export const removeFriend = async (userId: string) => {
  try {
    const response = await fetch(`/api/users/me/friends/${userId}`, {
      method: "DELETE",
    });
    return response.ok ? success(undefined) : error();
  } catch {
    return error();
  }
};
