import { BackFromMissing } from "@/components/shell/BackFromMissing";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Icon } from "@/components/ui/Icon";

// A staff page or record that does not exist in this workspace. Rendered inside the app shell.
export default function StaffNotFound() {
  return (
    <div className="empty">
      <Icon name="inbox" size={22} />
      <h1>Not found</h1>
      <span>This page or record does not exist, or it is not in this workspace.</span>
      <BackFromMissing />
      <ButtonLink href="/" variant="primary">
        Go to Home
      </ButtonLink>
    </div>
  );
}
