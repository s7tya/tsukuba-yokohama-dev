import styled from "@emotion/styled";

export const StatusCircle = styled.span<{
  status: "internal" | "others" | "inactive" | "limited";
}>`
  width: 14px;
  height: 14px;
  vertical-align: middle;
  margin: 0 8px 4px -22px;
  display: inline-block;
  box-sizing: border-box;
  border-radius: 50%;
  border: ${({ status }) =>
    status === "limited" ? "1px solid #ccc" : "none"};
  background: ${({ status }) =>
    status === "internal"
      ? "hsl(25, 80%, 65%)"
      : status === "others"
      ? "#ccc"
      : status === "limited"
      ? "transparent"
      : "#ccc"};
`;
