import { cx } from "@/components/ui/cx";
import { Icon } from "@/components/ui/Icon";

export interface AuthNoticeProps {
  tone: "ok" | "bad";
  title: string;
  text?: string;
}

export function AuthNotice({ tone, title, text }: AuthNoticeProps) {
  const bad = tone === "bad";
  return (
    <div className={cx("auth-ok", bad && "bad")} role={bad ? "alert" : "status"}>
      <Icon name={bad ? "alert" : "check"} size={22} />
      <div>
        <b>{title}</b>
        {text ? <span>{text}</span> : null}
      </div>
    </div>
  );
}
