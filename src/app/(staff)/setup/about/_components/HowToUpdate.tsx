// The same steps as docs/DEPLOY.md "Updating an install". Oakportal never pulls or builds itself: a person runs these on the server.
export function HowToUpdate() {
  return (
    <details className="about-how">
      <summary>How to update</summary>
      <p className="mut">Run these on the server, from the install{"'"}s app folder. Oakportal never updates itself.</p>
      <pre className="about-cmds">{[
        "git pull --ff-only",
        "npm ci",
        "npx prisma generate",
        "npx prisma migrate deploy",
        "npm run build",
        "APP_SURFACE=public npm run build",
        "# then restart the staff and public servers",
      ].join("\n")}</pre>
    </details>
  );
}
