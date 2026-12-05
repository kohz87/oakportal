# Changelog

## 0.2.0

- Setup › About shows the version Oakportal is running, the commit it was built from and when it was built. The version also appears quietly at the foot of the profile menu.
- Oakportal now checks GitHub for a newer release (once an hour in the background, or when an admin presses Check now). When one exists, About says so, links to what's new, and the bell shows a notice to people who can change workspace settings. Oakportal never updates itself.
- UPDATE_CHECK_ENABLED=false switches the check off; UPDATE_CHECK_REPO points it at a different repository.
- Releases are now tagged vX.Y.Z on main with a GitHub release. The steps are in docs/DEPLOY.md under "Releasing a version".

## 0.1.0

The first tagged version. What Oakportal already does:

- Clients: companies and contacts, relationships, ACRA lookups, notes, calls and meetings.
- Work: tasks, filing deadlines with rules, pipelines and a calendar.
- Documents: a vault, forms and requests, document generation including Word templates, and e-signing with signed copies and certificates.
- Money: services catalogue, billing and invoices, with exchange rates.
- Setup: users and roles, workspace settings, connectors, audit logs, recycle bin, backups and restore.
- Oakcloud import, to bring an Oakcloud backup into Oakportal.
- Score integration: Ask Score, the Score panel and the MCP connection for agents.
