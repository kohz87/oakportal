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
- Oakportal creates its own calendar ("Oakportal deadlines") inside this mailbox. Staff add it in Outlook once the mailbox owner shares that calendar with them (this part is Outlook, not Oakportal, and is not covered by the pages above).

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

SharePoint stays **off** until an admin ticks **File signed copies to SharePoint** in the connector (it needs the Site ID). A site entered or brought over from Oakcloud does nothing by itself. While it is off, no folder can be linked, the wizard's SharePoint tab is disabled, nothing is queued, and filings already queued wait (they are not sent to review). Once it is on (and the connector is enabled and the default Microsoft 365 connector):
- **Company folders.** On a company's Documents tab, "Link a folder" searches the folders directly under `Clients` in the library by the company's name, and offers them to pick, or creates `Clients › <company name>` (characters SharePoint refuses become "-", a trailing period is dropped). Link, check again and unlink need the permission to change companies. Unlinking never touches SharePoint.
- **Signed copies.** When an envelope completes, each signed PDF is queued and a background job (every 2 minutes) files it in the company's folder under `Signed documents › <year>`, or under `Ad hoc signing › <year>` in the library when there is no company, the company has no linked folder, or the linked folder has been deleted. Nothing is ever replaced: a name already in use gets " (2)", " (3)", and a file already there counts as this copy's own only when its content is the same (Microsoft's QuickXorHash). Every file goes through an upload session, in 5 MiB pieces; after a lost answer or a timeout the upload goes on from where Microsoft says it stands, and a session that is given up is cancelled. A copy that cannot be filed is retried with growing waits (1, 2, 4, 8, 16 minutes); after the sixth try it is given up (server trouble) or sent to a person (access refused, folder missing). A problem no wait can fix (a file where a folder is needed, no free name) goes to a person at once. Retry files a copy through the connection now in use. The "SharePoint filing" list on the E-signing page shows what is waiting or stuck, with Retry and Mark as done. The envelope page shows, from these filings, what became of its copies.
- **Envelope wizard.** The SharePoint tab on step 1 browses the company's linked folder (or `Clients` for an envelope with no company) and copies the PDFs you tick into the envelope. Files over 25 MB or that are not PDFs are refused. The copy is kept in Oakportal, so a later change in SharePoint does not alter what was sent.
- The app needs **write** on the site (step 2 above). A set Library ID is looked up through the site, so an ID from another site is refused. File names that SharePoint blocks (CON, NUL, desktop.ini and the like) are changed with a "-", and a name is shortened so the whole path stays under 400 characters. The upload address is called without the token, as Microsoft requires.
- **Not done yet:** generated documents are **not** filed to SharePoint when they are finalised (only the signed copies of envelopes are; a generated document that goes through signing is filed as a signed copy), and restoring a backup from SharePoint.

## 6. Sign-in with Microsoft (only if you will use it)

Pages: https://learn.microsoft.com/en-us/entra/identity-platform/reply-url and https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc

1. In the app registration open **Authentication > Add a platform > Web** and add the redirect URI `https://staff.firm.example/auth/microsoft/callback` (your staff site's address, then `/auth/microsoft/callback`).
2. Microsoft only accepts `https` redirect addresses, except for localhost during development. **The staff site must be served over HTTPS before this works**, and Oakportal will not let you switch sign-in on until it is.
3. Existing active staff can sign in with Microsoft; people who are not already staff in Oakportal cannot. Password sign-in stays.

## 7. Enter the values in Oakportal

Setup > Connectors > Add connector > **Microsoft 365** (admin only).

| Field | Value |
|---|---|
| Tenant ID, Client ID | From step 1 |
| Client secret | The secret **Value** from step 2 |
| Site ID, Library ID | From step 5 (leave both empty if you do not use SharePoint) |
| File signed copies to SharePoint | Tick to turn SharePoint on (needs the Site ID); off by default |
| Mailbox address | `office@firm.example` |
| Send email from this mailbox | Tick to send all Oakportal email through it (`MAIL_MODE=outbox` still forces the local outbox) |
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
