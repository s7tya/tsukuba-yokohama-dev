import styled from "@emotion/styled";
import { useEffect, useState } from "react";
import {
  acceptFriendRequest,
  createUser,
  fetchFriendsData,
  type FriendUser,
  fetchUserMe,
  postSignin,
  postSignout,
  rejectFriendRequest,
  removeFriend,
  updateUser,
} from "../libs/api";

const Wrapper = styled.div`
  width: calc(100% - 64px);
  max-width: 800px;
  min-height: calc(60dvh - 40px);
  flex-shrink: 0;
  margin: 0 auto 0 auto;
  padding-top: 24px;
  flex-direction: column;
  background: #fff;
  box-sizing: border-box;
  scroll-snap-align: start;
`;

const FormWrapper = styled.div`
  display: flex;
  gap: 32px;

  @media screen and (width < 800px) {
    flex-direction: column;
  }
`;

const Form = styled.form`
  flex-grow: 1;
  display: flex;
  flex-direction: column;
`;

const H2 = styled.h2`
  color: #333;
  font-size: 1em;
  margin: 0;
`;

const FormContent = styled.div`
  display: flex;
  margin-bottom: auto;
  flex-direction: column;
  gap: 8px;
`;

const Row = styled.div`
  display: flex;
  gap: 16px;

  @media screen and (width < 800px) {
    flex-direction: column;
    gap: 16px;
  }
`;

const TextBox = styled.input`
  width: 100%;
  font-size: inherit;
  margin-top: -4px;
  padding: 4px 8px 4px 8px;
  border: none;
  border-bottom: 1px solid #ccc;
  border-radius: 0;
  box-sizing: border-box;
`;

const Heading = styled.div`
  color: #666;
  font-size: 14px;
  font-weight: 400;
  margin-bottom: 4px;
`;

const Visibility = styled.div`
  display: flex;
  gap: 16px;

  @media screen and (width < 800px) {
    flex-direction: column;
    gap: 8px;
  }
`;

const Buttons = styled.div`
  display: flex;
  gap: 12px;
  margin-top: 8px;

  @media screen and (width < 600px) {
    flex-direction: column;
    gap: 8px;
  }
`;

const Button = styled.button`
  width: 100%;
  color: inherit;
  font-size: inherit;
  padding: 6px 0;
  cursor: pointer;
  border: none;
  border-radius: 4px;
  background: #f6f6f6;

  &:hover {
    background: #eee;
  }
`;

const SocialSection = styled.section`
  margin-top: 24px;
`;

const SocialList = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 8px 0 0 0;
  padding: 0;
  list-style: none;
`;

const SocialItem = styled.li`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 6px 0;
  border-bottom: 1px solid #eee;

  @media screen and (width < 600px) {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }
`;

const SocialLink = styled.a`
  color: inherit;
  text-decoration: none;
  text-underline-offset: 4px;

  &:hover {
    text-decoration: underline;
  }
`;

const SmallButtons = styled.div`
  display: flex;
  gap: 8px;

  @media screen and (width < 600px) {
    width: 100%;
  }
`;

const SmallButton = styled(Button)`
  width: auto;
  min-width: 96px;
  padding: 4px 12px;

  @media screen and (width < 600px) {
    width: 100%;
  }
`;

const EmptyText = styled.p`
  color: #666;
  margin: 8px 0 0 0;
`;

const SocialUserLink = ({ user }: { user: FriendUser }) => (
  <SocialLink href={`/@${user.screenName}`}>
    {user.name}（@{user.screenName}）
  </SocialLink>
);

const AccountForm = () => {
  const [registered, setRegistered] = useState<
    "registered" | "unregistered" | "loading"
  >("loading");

  const [screenName, setScreenName] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [visibility, setVisibility] = useState<
    "public" | "private" | "internal" | "friends"
  >("public");
  const [displaysPast, setDisplaysPast] = useState(true);
  const [listed, setListed] = useState(false);
  const [token, setToken] = useState("");
  const [friendRequests, setFriendRequests] = useState<FriendUser[]>([]);
  const [friends, setFriends] = useState<FriendUser[]>([]);

  const reloadFriendsData = async () => {
    const result = await fetchFriendsData();
    if (result.type === "success") {
      setFriendRequests(result.value.requests);
      setFriends(result.value.friends);
    }
  };

  const register = async () => {
    const result = await createUser(screenName, name);
    if (result.type === "success") {
      setRegistered("registered");
      reloadFriendsData();
    } else {
      if (result.subtype === "ID_ALREADY_USED") {
        alert("指定された ID は既に使用されています");
      } else {
        alert("登録に失敗しました");
      }
    }
  };

  const update = async () => {
    const result = await updateUser(
      screenName,
      name,
      message,
      visibility,
      listed,
      displaysPast
    );
    if (result.type === "success") {
      alert("更新しました");
    } else {
      if (result.subtype === "ID_ALREADY_USED") {
        alert("指定された ID は既に使用されています");
      } else {
        alert("更新に失敗しました");
      }
    }
  };

  const regenerateToken = async () => {
    const ok = window.confirm(
      "トークンを再発行して表示しますか？\n（現在のトークンは失効します。サインインの状態は維持されます）"
    );
    if (!ok) {
      return;
    }
    window.open("/api/users/me/token", "_blank");
  };

  const signin = async () => {
    const result = await postSignin(token);
    if (result.type === "success") {
      const user = result.value;
      setRegistered("registered");
      setScreenName(user.screenName);
      setName(user.name);
      setMessage(user.message);
      setVisibility(user.visibility);
      setDisplaysPast(user.displaysPast);
      setListed(user.listed);
      setToken("");
      reloadFriendsData();
    } else {
      alert("サインインに失敗しました");
    }
  };

  const signout = async () => {
    const ok = window.confirm(
      "サインアウトしますか？\n（サインアウトする前に、必ず現在のトークンをメモしてください）"
    );
    if (!ok) {
      return;
    }
    const result = await postSignout();
    if (result.type === "success") {
      setRegistered("unregistered");
      setFriendRequests([]);
      setFriends([]);
    } else {
      alert("サインアウトに失敗しました");
    }
  };

  useEffect(() => {
    (async () => {
      const result = await fetchUserMe();
      if (result.type === "success") {
        const user = result.value;
        setRegistered("registered");
        setScreenName(user.screenName);
        setName(user.name);
        setMessage(user.message);
        setVisibility(user.visibility);
        setDisplaysPast(user.displaysPast);
        setListed(user.listed);
        reloadFriendsData();
      } else {
        setRegistered("unregistered");
      }
    })();
  }, []);

  return (
    <Wrapper>
      {registered === "loading" ? (
        <div>Loading...</div>
      ) : (
        <>
          {registered === "registered" ? (
            <Form onSubmit={(e) => e.preventDefault()}>
              <H2>アカウント情報</H2>
              <FormContent>
                <Row>
                  <label style={{ flexGrow: 2 }}>
                    <Heading>ID（[a-zA-Z0-9_]、4–16文字）</Heading>
                    <TextBox
                      type="text"
                      value={screenName}
                      onChange={(e) => setScreenName(e.target.value)}
                    />
                  </label>
                  <label style={{ flexGrow: 2 }}>
                    <Heading>名前</Heading>
                    <TextBox
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                  {registered === "registered" && (
                    <label style={{ flexGrow: 3 }}>
                      <Heading>ひとこと</Heading>
                      <TextBox
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                      />
                    </label>
                  )}
                </Row>
                {registered === "registered" && (
                  <>
                    <div>
                      <Heading>公開設定</Heading>
                      <Visibility>
                        <div>
                          <label>
                            <input
                              type="radio"
                              name="visibility"
                              checked={visibility === "public"}
                              onChange={() => setVisibility("public")}
                            />
                            公開
                          </label>
                          <label>
                            <input
                              type="radio"
                              name="visibility"
                              checked={visibility === "private"}
                              onChange={() => setVisibility("private")}
                            />
                            非公開
                          </label>
                          <label>
                            <input
                              type="radio"
                              name="visibility"
                              checked={visibility === "internal"}
                              onChange={() => setVisibility("internal")}
                            />
                            学内限定
                          </label>
                          <label>
                            <input
                              type="radio"
                              name="visibility"
                              checked={visibility === "friends"}
                              onChange={() => setVisibility("friends")}
                            />
                            フレンド限定
                          </label>
                        </div>
                        <div>
                          <label>
                            <input
                              type="checkbox"
                              checked={listed}
                              onChange={(e) => setListed(e.target.checked)}
                            />
                            一覧に表示
                          </label>
                        </div>
                        <div>
                          <label>
                            <input
                              type="checkbox"
                              checked={displaysPast}
                              onChange={(e) =>
                                setDisplaysPast(e.target.checked)
                              }
                            />
                            過去の記録を表示
                          </label>
                        </div>
                      </Visibility>
                    </div>
                  </>
                )}
              </FormContent>
              <Buttons>
                <Button onClick={update}>更新</Button>
                <Button onClick={regenerateToken}>トークン再生成</Button>
                <Button onClick={signout}>サインアウト</Button>
              </Buttons>
              <SocialSection>
                <H2>フレンドリクエスト</H2>
                {friendRequests.length > 0 ? (
                  <SocialList>
                    {friendRequests.map((user) => (
                      <SocialItem key={user.id}>
                        <SocialUserLink user={user} />
                        <SmallButtons>
                          <SmallButton
                            onClick={async () => {
                              const result = await acceptFriendRequest(user.id);
                              if (result.type === "success") {
                                reloadFriendsData();
                              } else {
                                alert("承認に失敗しました");
                              }
                            }}
                          >
                            承認
                          </SmallButton>
                          <SmallButton
                            onClick={async () => {
                              const result = await rejectFriendRequest(user.id);
                              if (result.type === "success") {
                                reloadFriendsData();
                              } else {
                                alert("拒否に失敗しました");
                              }
                            }}
                          >
                            拒否
                          </SmallButton>
                        </SmallButtons>
                      </SocialItem>
                    ))}
                  </SocialList>
                ) : (
                  <EmptyText>届いている申請はありません</EmptyText>
                )}
              </SocialSection>
              <SocialSection>
                <H2>フレンドリスト</H2>
                {friends.length > 0 ? (
                  <SocialList>
                    {friends.map((user) => (
                      <SocialItem key={user.id}>
                        <SocialUserLink user={user} />
                        <SmallButtons>
                          <SmallButton
                            onClick={async () => {
                              const ok =
                                window.confirm("フレンドを削除しますか？");
                              if (!ok) {
                                return;
                              }
                              const result = await removeFriend(user.id);
                              if (result.type === "success") {
                                reloadFriendsData();
                              } else {
                                alert("フレンドの削除に失敗しました");
                              }
                            }}
                          >
                            フレンドを削除
                          </SmallButton>
                        </SmallButtons>
                      </SocialItem>
                    ))}
                  </SocialList>
                ) : (
                  <EmptyText>フレンドはいません</EmptyText>
                )}
              </SocialSection>
            </Form>
          ) : (
            <FormWrapper>
              <Form onSubmit={(e) => e.preventDefault()}>
                <H2>アカウント登録</H2>
                <FormContent>
                  <Row>
                    <label style={{ flexGrow: 2 }}>
                      <Heading>ID（[a-z0-9_]、4–16文字）</Heading>
                      <TextBox
                        type="text"
                        value={screenName}
                        onChange={(e) => setScreenName(e.target.value)}
                      />
                    </label>
                  </Row>
                  <Row>
                    <label style={{ flexGrow: 2 }}>
                      <Heading>名前</Heading>
                      <TextBox
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </label>
                  </Row>
                </FormContent>
                <Buttons>
                  <Button onClick={register}>登録</Button>
                </Buttons>
              </Form>
              <Form onSubmit={(e) => e.preventDefault()}>
                <H2>サインイン</H2>
                <FormContent>
                  <Row>
                    <label style={{ flexGrow: 2 }}>
                      <Heading>トークン</Heading>
                      <TextBox
                        type="text"
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                      />
                    </label>
                  </Row>
                </FormContent>
                <Buttons>
                  <Button onClick={signin}>サインイン</Button>
                </Buttons>
              </Form>
            </FormWrapper>
          )}
        </>
      )}
    </Wrapper>
  );
};

export default AccountForm;
