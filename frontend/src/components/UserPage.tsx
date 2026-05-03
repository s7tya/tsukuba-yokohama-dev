import styled from "@emotion/styled";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

import {
  fetchUser,
  sendFriendRequest,
  type UserWithCheckins,
} from "../libs/api";
import HistoryYearMap from "./HistoryYearMap";
import HistoryMonthTable from "./HistoryMonthTable";
import useCheckin, { isInternal } from "../libs/useCheckin";
import { StatusCircle } from "./utils";

const Header = styled.header`
  margin-bottom: 24px;
`;

const HeaderTitleRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 4px;

  @media screen and (width < 600px) {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }
`;

const H2 = styled.h2`
  font-size: 18px;
  font-weight: bold;
  margin: 0;
`;

const Message = styled.p`
  margin: 0 0 8px 0;
`;

const Status = styled.p`
  width: 100%;
  margin: 0;
  padding-left: 22px;
  white-space: nowrap;
  overflow: hidden;
`;

const LastUpdate = styled.span`
  color: #666;
`;

const H3 = styled.h3`
  font-size: 1em;
  margin: 24px 0 0 0;
`;

const ScreenName = styled.span`
  font-weight: normal;
`;

const P = styled.p`
  margin: 0 0 16px 0;
`;

const FriendOnlyMessage = styled.p`
  margin: 0;
`;

const FriendButton = styled.button`
  color: inherit;
  font-size: inherit;
  min-width: 160px;
  padding: 4px 12px;
  cursor: pointer;
  border: none;
  border-radius: 4px;
  background: #f6f6f6;

  &:hover:not(:disabled) {
    background: #eee;
  }

  &:disabled {
    color: #999;
    cursor: default;
  }

  @media screen and (width < 600px) {
    width: 100%;
  }
`;

const TweetAnchor = styled.a`
  color: #999;
  text-decoration: none;
  text-underline-offset: 4px;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`;

const UserPage = () => {
  const { screenName } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState<UserWithCheckins | null>(null);
  const usedCheckin = useCheckin();
  const {
    lastCheckin,
    thisMonthTime,
    thisMonthDays,
    checkinsPerHour,
    setCheckins,
  } = usedCheckin;

  const tweet = useCallback(() => {
    if (!user) {
      return;
    }
    let message = "";
    if (lastCheckin) {
      if (lastCheckin.active) {
        message = `${user.name}は${
          isInternal(lastCheckin.location) ? "筑波大学" : "学外"
        }にいます`;
      } else {
        message = `${user.name}がどこにいるかは不明です`;
      }
    } else {
      message = `${user.name}の記録はありません`;
    }
    const messageWithUrl = `${message}\nhttps://tsukuba.yokohama.dev/@${user.screenName}`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      messageWithUrl
    )}`;
    window.open(url, "_blank");
  }, [user, lastCheckin, screenName]);

  useEffect(() => {
    (async () => {
      if (!screenName || !screenName.startsWith("@")) {
        return;
      }
      const result = await fetchUser(screenName.slice(1));
      if (result.type === "success") {
        setUser(result.value);
        setCheckins(result.value.checkins);
      } else {
        navigate("/");
      }
    })();
  }, [location]);

  const requestFriend = async () => {
    if (!user) {
      return;
    }
    const result = await sendFriendRequest(user.screenName);
    if (result.type === "success") {
      setUser({
        ...user,
        friendshipStatus: result.value.friendshipStatus,
      });
    } else {
      alert("フレンド申請の送信に失敗しました");
    }
  };

  const friendButtonText =
    user?.friendshipStatus === "friend"
      ? "フレンドです"
      : user?.friendshipStatus === "request_sent"
      ? "申請済み"
      : user?.friendshipStatus === "request_received"
      ? "申請が届いています"
      : "フレンド申請を送る";

  return (
    <main>
      <Header>
        <HeaderTitleRow>
          <H2>
            {user?.name}
            <ScreenName>（@{user?.screenName}）</ScreenName>
          </H2>
          {user && user.friendshipStatus !== "self" && (
            <FriendButton
              onClick={requestFriend}
              disabled={user.friendshipStatus !== "none"}
            >
              {friendButtonText}
            </FriendButton>
          )}
        </HeaderTitleRow>
        {user && !user.isVisible ? (
          <FriendOnlyMessage>フレンドのみに公開されています</FriendOnlyMessage>
        ) : (
          <>
            <Message>{user?.message}</Message>
            <Status>
              {lastCheckin ? (
                lastCheckin.active ? (
                  <>
                    <StatusCircle
                      status={
                        isInternal(lastCheckin.location) ? "internal" : "others"
                      }
                    />
                    現在：
                    {isInternal(lastCheckin.location) ? "筑波大学" : "学外"}
                    <br />
                    <LastUpdate>最終更新：{lastCheckin.date}</LastUpdate>
                    <TweetAnchor onClick={tweet}>（ツイート）</TweetAnchor>
                  </>
                ) : (
                  <>
                    <StatusCircle status="inactive" />
                    現在：不明
                    <br />
                    <LastUpdate>
                      最終更新：
                      {isInternal(lastCheckin.location)
                        ? "筑波大学"
                        : "学外"} ／ {lastCheckin.date}
                      <TweetAnchor onClick={tweet}>（ツイート）</TweetAnchor>
                    </LastUpdate>
                  </>
                )
              ) : (
                <>
                  <StatusCircle status="inactive" />
                  記録なし<TweetAnchor onClick={tweet}>（ツイート）</TweetAnchor>
                </>
              )}
            </Status>
          </>
        )}
      </Header>

      {user?.isVisible && (
        <>
          <H3>いっかげつのきろく</H3>
          <P>
            今月は {thisMonthTime} 時間（{thisMonthDays} 日）大学にいました
          </P>
          <HistoryMonthTable checkinsPerHour={checkinsPerHour} />

          <H3>ことしのきろく</H3>
          <HistoryYearMap usedCheckin={usedCheckin} />
        </>
      )}
    </main>
  );
};

export default UserPage;
