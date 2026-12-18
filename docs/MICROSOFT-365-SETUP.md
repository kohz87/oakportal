# Setting up Microsoft 365 for Oakportal

One Microsoft Entra app registration lets Oakportal use five things, each with its own switch in Setup > Connectors > Microsoft 365, all **off** until you turn them on:

| Feature | What it does | Graph permission it uses |
|---|---|---|
| Send email | Every Oakportal email goes out from one shared mailbox | Mail.Send (application) |
| Read the mailbox | Emails to or from a known contact or company address become a Communication row (subject, people, time, Outlook link; no body, no attachment) | Mail.ReadBasic.All (application) |
| Calendar | Open deadlines and task due dates appear in one calendar of the shared mailbox | Calendars.ReadWrite (application) |
| SharePoint | Client folders and signed copies | Sites.Selected (application) |
| Sign-in | "Sign in with Microsoft" for existing staff | openid, profile, email (delegated) |

You need an account that can create app registrations and grant admin consent in Microsoft Entra. Consent for application permissions (`Sites.Selected` is one) needs **Privileged Role Administrator** or **Global Administrator**: Microsoft says Cloud Application Administrator and Application Administrator can consent to any API except Microsoft Graph application permissions (https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent), and one that can run Exchange Online PowerShell as an Exchange administrator (the Organization Management role group). Names below are made-up examples: `office@firm.example` is the shared mailbox, `staff.firm.example` the staff site.

Each step names the Microsoft Learn page it comes from. Microsoft changes its portals, so follow the page if a button has moved. Nothing here was run against a real tenant when this guide was written; Oakportal's code is tested against a stand-in for Graph only (see "Check it works" at the end).

## 1. Register the app (single tenant)

Page: https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app

1. In the Microsoft Entra admin centre open **App registrations > New registration**.
2. Name it, for example `Oakportal`. Under **Supported account types** choose **Single tenant only**.
3. Leave the redirect URI empty for now (step 6 adds it if you use sign-in) and choose **Register**.
4. On the app's **Overview** page copy the **Directory (tenant) ID** and the **Application (client) ID**. They go into Oakportal in step 7.

## 2. Create a client secret and note when it expires

Page: https://learn.microsoft.com/en-us/entra/identity-platform/how-to-add-credentials

1. Open **Certificates & secrets > Client secrets > New client secret**, add a description (`Oakportal`) and choose an expiry.
2. Microsoft limits a secret to 24 months and recommends less than 12. **Write the expiry date in your calendar.** When it passes, Microsoft Graph refuses Oakportal and the connection test says "Token: refused (401)". Create a new secret before then and paste it into Oakportal (the old one keeps working until it expires).
3. Copy the secret's **Value** now. Microsoft shows it only once, and never again after you leave the page. (Do not copy the Secret ID column: that is not the secret.)

## 3. Permissions and admin consent

Page: https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-configure-app-access-web-apis

Open **API permissions > Add a permission > Microsoft Graph**.

- **Application permissions**: `Sites.Selected` (only if you use SharePoint).
- **Delegated permissions**: `openid`, `profile`, `email` (only if you will use sign-in).
- Mail and calendar: see step 4. **Do not give admin consent in Entra for `Mail.Send`, `Mail.ReadBasic.All` or `Calendars.ReadWrite`.** Granting them there gives the app those rights on every mailbox in the company; step 4 gives the same rights on one mailbox only. Microsoft says the two grants are independent and add up, so an Entra grant would undo the limit. 
  **If you already granted any of them**, removing the rows is not enough: consent that was granted stays until it is revoked. In **App registrations > Oakportal > API permissions** choose the **...** menu next to each of those permissions and **Revoke admin consent** (or in **Enterprise applications > Oakportal > Permissions** choose the permission and revoke it). Then check **Enterprise applications > Oakportal > Permissions**: it must list **no** `Mail.*` or `Calendars.*` application permission. A tenant-wide grant left there silently undoes the one-mailbox limit of step 4. Sources: https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-configure-app-access-web-apis and https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-application-permissions
- A new app registration already has the delegated permission `User.Read`. Leave it; Oakportal does not need more than that for sign-in beyond `openid`, `profile` and `email`.

Then choose **Grant admin consent for <your tenant>** and confirm. The status column must say "Granted" for `Sites.Selected`, `User.Read` and the three delegated sign-in permissions only; never for Mail or Calendars.

## 4. Limit mail and calendar to the one shared mailbox (Exchange RBAC for Applications)

Page: https://learn.microsoft.com/en-us/exchange/permissions-exo/application-rbac

Run these in PowerShell as an Exchange administrator. Replace the made-up values.

```powershell
Connect-ExchangeOnline

# 1. Tell Exchange about the app. Use the IDs from Entra > Enterprise applications > Oakportal
#    (not from App registrations: Microsoft says those show different values).
New-ServicePrincipal -AppId <Application (client) ID> -ObjectId <Enterprise application object ID> -DisplayName "Oakportal"

# 2. A scope that contains only the shared mailbox.
New-ManagementScope -Name "Oakportal shared mailbox" -RecipientRestrictionFilter "PrimarySmtpAddress -eq 'office@firm.example'"

# 3. Give the app each right, limited to that scope.
New-ManagementRoleAssignment -App "Oakportal" -Role "Application Mail.Send"          -CustomResourceScope "Oakportal shared mailbox"
New-ManagementRoleAssignment -App "Oakportal" -Role "Application Mail.ReadBasic"     -CustomResourceScope "Oakportal shared mailbox"
New-ManagementRoleAssignment -App "Oakportal" -Role "Application Calendars.ReadWrite" -CustomResourceScope "Oakportal shared mailbox"

# 4. Check: InScope must be True for the shared mailbox and False for any other mailbox.
Test-ServicePrincipalAuthorization -Identity "Oakportal" -Resource office@firm.example | Format-Table
Test-ServicePrincipalAuthorization -Identity "Oakportal" -Resource someone.else@firm.example | Format-Table
```

Notes from the page and where this guide had to choose:

- The Exchange role names are `Application Mail.Send`, `Application Mail.ReadBasic` and `Application Calendars.ReadWrite`. Exchange has no role called "Mail.ReadBasic.All"; `Application Mail.ReadBasic` is the matching one. It cannot read message bodies or attachments, which is what Oakportal wants.
- The page's own example scope uses a custom attribute, and recommends an administrative unit where you can use one. The `PrimarySmtpAddress` filter for a single mailbox comes from Microsoft's list of filterable recipient properties (https://learn.microsoft.com/en-us/powershell/exchange/recipientfilter-properties), which recommends the same filter shape for one address.
- A change can take **30 minutes to 2 hours** to take effect (the page says so). `Test-ServicePrincipalAuthorization` ignores that wait, so use it to check the setting and the Oakportal connection test to check that Microsoft has caught up.
- The shared mailbox must exist already. Whether it needs a licence for mail and calendar use was not confirmed by the pages read for this guide: check with Microsoft or your reseller.
- **The first real mailbox read must confirm that message delta works with the scoped role.** Microsoft's message delta page lists `Mail.ReadBasic.All` as the least privileged application permission (https://learn.microsoft.com/en-us/graph/api/message-delta), and the Exchange role `Application Mail.ReadBasic` scoped to one mailbox is this guide's matching choice; no page read for this guide shows delta running under a scoped role. If **Sync now** on the Communication page says "The app may not read this mailbox" (a 403 from delta), the role, the scope or the 30 minute to 2 hour wait is the first thing to check. The connection test only lists one inbox message, so it can pass while delta is still refused.
- Message delta with a received-time filter (how the first read limits itself to the look-back days) returns at most 5,000 messages according to Microsoft (https://learn.microsoft.com/en-us/graph/delta-query-messages). On a very busy mailbox a long look-back can therefore come up short; use fewer days.
- An email address added to a company or contact after a read does not pick up earlier mail: the read has already moved past it, and mail that matched no known address is not kept. Mail from then on is picked up. There is no way yet to force a new look-back from the app; the only workaround is for a developer to clear the saved place of the folders (the `deltaLink` of the connector's `MailboxSyncState` rows). Saving the connector with a different shared mailbox does clear it, so the new mailbox is read from the look-back window.
- The read happens every 15 minutes in the background and on **Sync now**. Deleting mail in Outlook does not delete the record in Oakportal.
- Oakportal creates its own calendar ("Oakportal deadlines") inside this mailbox. Staff add it in Outlook once the mailbox owner shares that calendar with them (this part is Outlook, not Oakportal, and is not covered by the pages above).
- **Changing the calendar name** moves the calendar: Oakportal removes its own events from the old calendar and fills the new one. If removing some of them fails, it keeps the old calendar in mind and tries again at the next run before it fills the new one. **Changing the shared mailbox** does not clean up the old mailbox: Oakportal only ever works in the mailbox that is set now, so the events it added to the old mailbox stay there until someone deletes the "Oakportal deadlines" calendar (or its events) in Outlook. Do that before or just after the change.

### First live check of the firm calendar (before you switch it on)

Oakportal finds its own events in the calendar with a Microsoft Graph query that has **not yet been run against a real mailbox**. The page that documents it (https://learn.microsoft.com/en-us/graph/api/singlevaluelegacyextendedproperty-get) shows the filter on a list of events but shows `$expand` only on a single event. Oakportal stops, and changes nothing, if Graph answers without the marker it needs (the message says "did not return the marker"). Check this once with a test mailbox or a test calendar first:

1. Turn on "Put deadlines and task due dates in the firm calendar" for the connector and press **Sync calendar now**. Expect "Created the calendar. Firm calendar synced: N added…".
2. Press it again. Expect "The firm calendar is up to date." If it instead adds the same events again, or stops with the "marker" message, **switch the calendar off** and tell the developer: the query is not answered as expected.
3. Add an event of your own to the calendar in Outlook, then press the button again. Your event must still be there afterwards.
4. Delete one Oakportal event in Outlook and press the button: it must come back.

5. Look at the result line of every run in which nothing was changed in Oakportal or Outlook. It must say "up to date", never "updated N". If a run with no changes says "updated" with a number, Graph's list is coming back empty or without the events: Oakportal then sends every event again on every run (no copies are made, but it is wrong). **Switch the calendar off** and tell the developer.

Only after steps 1 to 5 pass should the calendar stay switched on.

## 5. SharePoint: write access to one site (Sites.Selected)

Pages: https://learn.microsoft.com/en-us/graph/permissions-selected-overview and https://learn.microsoft.com/en-us/graph/api/site-post-permissions

`Sites.Selected` alone gives the app access to nothing. A SharePoint administrator grants it on the one site:

1. Find the site ID (page https://learn.microsoft.com/en-us/graph/api/site-getbypath): `GET https://graph.microsoft.com/v1.0/sites/firm.sharepoint.com:/sites/Clients`. The `id` in the answer looks like `firm.sharepoint.com,<guid>,<guid>`. That whole text is the **Site ID** for Oakportal.
2. Grant the app **write** on that site: `POST https://graph.microsoft.com/v1.0/sites/{siteId}/permissions` with this body (the app's client ID goes in `id`):

   ```json
   { "roles": ["write"], "grantedToIdentities": [ { "application": { "id": "<Application (client) ID>", "displayName": "Oakportal" } } ] }
   ```

   Microsoft answers `201 Created`. The person (or app) who sends this request must have **all** of these, according to the page:
   - the delegated permission `Sites.FullControl.All` (when signed in as a user, as in Graph Explorer);
   - the role **SharePoint Administrator** or higher;
   - membership of the target SharePoint site.

   Do it with Graph Explorer, not with Oakportal's app. Graph Explorer asks you to consent to `Sites.FullControl.All` for itself; **afterwards revoke that consent** (Entra admin centre > Enterprise applications > Graph Explorer > Permissions), so it does not stay.
3. Leave the **Library ID** empty in Oakportal to use the site's default document library.

### What Oakportal does with the site

SharePoint stays **off** until an admin ticks **File to SharePoint (signed copies and finalised documents)** in the connector (it needs the Site ID). A site entered or brought over from Oakcloud does nothing by itself. While it is off, no folder can be linked, the wizard's SharePoint tab is disabled, nothing is queued, and filings already queued wait (they are not sent to review). Once it is on (and the connector is enabled and the default Microsoft 365 connector):
- **Company folders.** Client folders live in one folder of the library, named in the connector's **Clients folder** setting: `Clients` when left blank, or a path such as `Operations/0. ZZ Client Files`. On a company's Documents tab, "Link a folder" offers the folders in it that match the company's name, lets you search or browse it at any depth, creates `<Clients folder> › <company name>` (characters SharePoint refuses become "-", a trailing period is dropped), or creates a folder with a name you type. Only folders inside the clients folder can be linked: not that folder itself, not one that holds another company's linked folder, not one inside another company's linked folder (new folders cannot be made in there either), and not one already linked to another company. Link, check again and unlink need the permission to change companies. Unlinking never touches SharePoint.
- **Signed copies.** When an envelope completes, each signed PDF is queued and a background job (every 2 minutes) files it in the company's folder under `Signed documents › <year>`, or under `Ad hoc signing › <year>` in the library when there is no company, the company has no linked folder, or the linked folder has been deleted. Nothing is ever replaced: a name already in use gets " (2)", " (3)", and a file already there counts as this copy's own only when its content is the same (Microsoft's QuickXorHash). Every file goes through an upload session, in 5 MiB pieces; after a lost answer or a timeout the upload goes on from where Microsoft says it stands, and a session that is given up is cancelled. A copy that cannot be filed is retried with growing waits (1, 2, 4, 8, 16 minutes); after the sixth try it is given up (server trouble) or sent to a person (access refused, folder missing). A problem no wait can fix (a file where a folder is needed, no free name) goes to a person at once. Retry files a copy through the connection now in use, and points it at the company's folder link in the library now set up (a copy whose company has no link there goes to Ad hoc signing). A company folder in another library than the one now set up counts as missing: the copy goes to Ad hoc signing. A copy whose filing was cut short on every try (the program stopped each time) is sent to a person instead of being tried for ever. The "SharePoint filing" list on the E-signing page shows what is waiting or stuck, with Retry and Mark as done. The envelope page shows, from these filings, what became of its copies.
- **Envelope wizard.** The SharePoint tab on step 1 starts in the company's linked folder (or the clients folder for an envelope with no company), can go up as far as the clients folder, and copies each PDF you add into the envelope. A linked folder outside the clients folder can only be browsed downwards. Files over 25 MB or that are not PDFs are refused. The copy is kept in Oakportal, so a later change in SharePoint does not alter what was sent.
- The app needs **write** on the site (step 2 above). A set Library ID is looked up through the site, so an ID from another site is refused. File names that SharePoint blocks (CON, NUL, desktop.ini and the like) are changed with a "-", and a name is shortened so the whole path stays under 400 characters. The upload address is called without the token, as Microsoft requires.
- **Generated documents:** when a generated document is finalised on its own, and the same switch ("File to SharePoint (signed copies and finalised documents)") is on, its PDF is also filed to SharePoint by the same background job. It goes into the company's linked folder, under the template's subfolder when the template has one, otherwise under `Generated documents › <year>` (the year of finalising, Singapore time). A template route SharePoint would refuse (a blocked name such as `CON`, or a forbidden character) falls back to the default folder. A document with no company, or a company with no linked folder, is not filed. **A document finalised only to be sent for signing (such as an agreement's letter) is not filed at that point: its signed copy is filed when signing completes. If the agreement is instead activated by hand without a completed envelope (for example it was signed on paper after the envelope was voided), the finalised letter is filed then.** An archived document is still filed, because it was finalised; a document that is reopened is not filed again (a filing that had not started is closed, and one that may already have uploaded is sent to the list for a person to check). When a company's folder was deleted in SharePoint, link the company to a folder again and press Retry: the filing then goes to the new folder. The filing list on the E-signing page shows these too, and the document's own page says "Filed to SharePoint", "Waiting to file" or that a person must look. Reopening means unlocking it or editing an agreement draft; a copy already filed stays in SharePoint, and finalising again files the new version next to it under a new name.
- **Not done yet:** restoring a backup from SharePoint.

## 6. Sign-in with Microsoft (only if you will use it)

Pages: https://learn.microsoft.com/en-us/entra/identity-platform/reply-url and https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc

1. In the app registration open **Authentication > Add a platform > Web** and add the redirect URI `https://staff.firm.example/auth/microsoft/callback` (your staff site's address, then `/auth/microsoft/callback`).
2. Microsoft only accepts `https` redirect addresses, except for localhost during development. **The staff site must be served over HTTPS before this works**, and Oakportal will not let you switch sign-in on until it is.
3. Existing active staff can sign in with Microsoft; people who are not already staff in Oakportal cannot. Password sign-in stays.
4. Enter the **Tenant ID** as the GUID (Entra admin centre > Overview), not a domain name such as `firm.onmicrosoft.com`: Oakportal will not save sign-in on with a domain name, because Microsoft's tokens name the tenant by its GUID. (A connector saved earlier with sign-in on and a domain name keeps working for mail and calendar, but sign-in is treated as off for it until you enter the GUID.)
5. **The first link:** a staff member's Oakportal email must be the same as their Microsoft sign-in name (user principal name, for example `alice@firm.example`). At their first Microsoft sign-in Oakportal matches them by that name and stores their Microsoft account id; from then on the account id is what identifies them, so a later change of name does not matter. The email address inside the token is not used for this.
6. Only the tenant's own members can sign in: **guest accounts are refused**.
7. Sign-in works for a person who is an active member of a workspace that switched sign-in on; a workspace that has not switched it on is not affected by another workspace's switch. A person who signed in with Microsoft cannot switch into a workspace that has not switched it on; they sign in with their password to open it.
8. If someone's Microsoft account was deleted and made again (it has a new account id), they are refused until an admin opens **Setup > Users > Edit** and chooses **Unlink Microsoft account**; their next sign-in then links again by their sign-in name.
9. Sign-in uses each workspace's one Microsoft 365 connector (the enabled default, else the only enabled one), the same one mail and the calendar use; a second enabled connector never switches sign-in on. When sign-in is turned off, the connector is switched off, or a person's Microsoft account is unlinked, sessions they opened with Microsoft stop working within about half a minute and they sign in again with their password. Password sessions are not affected, and the session itself is not ended in the list of sessions. The same happens in **every** workspace when two workspaces have sign-in on with a different tenant ID or client ID (a mismatch); saving sign-in on with ones that differ from another workspace's is refused for this reason. The session is not ended, so if sign-in is turned back on (or the person's account is linked again) within the 12 hours a session lasts, their earlier Microsoft sessions work again. After a security incident, end the person's sessions or change their password; do not rely on switching sign-in off.

## 7. Enter the values in Oakportal

Setup > Connectors > Add connector > **Microsoft 365** (admin only).

| Field | Value |
|---|---|
| Tenant ID, Client ID | From step 1 |
| Client secret | The secret **Value** from step 2 |
| Site ID, Library ID | From step 5 (leave both empty if you do not use SharePoint) |
| File to SharePoint (signed copies and finalised documents) | Tick to turn SharePoint on (needs the Site ID); off by default |
| Mailbox address | `office@firm.example` |
| Send email from this mailbox | Tick to send all Oakportal email through it (`MAIL_MODE=outbox` still forces the local outbox). The connector must be enabled, and be the default Microsoft 365 connector when you have more than one enabled (use **Make default** under Status). With only one enabled, it is used without that. **Send a test email to me** only sends when real mail would use this connector, so a pass means real mail goes through Graph |
| Read the mailbox into Communication, Look back (days) | Tick to read it; how far back the first read goes (1 to 365, default 30) |
| Put deadlines and task due dates in the firm calendar, Calendar name | Tick to use it; default name "Oakportal deadlines" |
| Let staff sign in with Microsoft 365 | Tick when the staff site is on HTTPS and step 6 is done |

A tick that needs the mailbox cannot be saved without a mailbox address. Choose **Test**: the result names each part, for example `Token: ok. SharePoint: ok. Mailbox: refused (403): the app has no access to this mailbox.` A 403 on the mailbox usually means step 4 is not finished or Microsoft has not caught up yet (up to 2 hours).

## What Oakportal stores, and what it never stores

Stores:
- The tenant ID, client ID, client secret (encrypted with `ENCRYPTION_KEY`, shown in Setup only as "set"), site and library IDs, the mailbox address and the switches.
- Mailbox read: for each email to or from a known contact or company address, the subject, the sender and recipients, the time and the Outlook link, on that company's Communication list. A synchronisation bookmark per mailbox folder.
- Calendar: a link between each Oakportal deadline or task and its Outlook event, with the event's content fingerprint. Events carry no ID numbers and no amounts.
- The Microsoft account ID of a staff member, once, at their first Microsoft sign-in.
- Short status text of the last sync or test (never a token).

Never stores:
- Access tokens on disk (they are kept in memory only, and a restart fetches a new one).
- Email bodies, attachments, or emails that match no known address.
- Microsoft account passwords: sign-in goes to Microsoft.

## Check it works

Oakportal's automated tests use a stand-in for Microsoft Graph and never call Microsoft. The first real check is the **Test** button in step 7, then switching on one feature at a time. The first mailbox read copies real client email details into the database, so turn it on only when you mean to.
