# Forum administrator setup

The server owns administrator permissions. A profile update cannot set a role.
Signed-out requests are rejected with 401 and ordinary accounts with 403.

`ADMIN_EMAIL` selects the intended initial administrator. Once that account
signs up and verifies the email through Clerk, visiting `/account` initializes
its role in that environment. There is no default or shared password.

The one-time completion record lives in `admin_bootstrap`; the active role
lives in `admin_users`. Removing the role does not rerun initial setup. Do not
remove the completion record to revoke privileges.

Development and production use separate identities and databases. Do not copy
development account IDs or replace production data with development data.
Publish applies the development schema to Replit's managed production database.
No production schema migration runs at startup or during the build.

GitHub branch pushes do not publish this workspace. After publishing, sign in
with the configured, verified email on the published site and open `/account`.
The page should show **Administrator account**, and thread pages should offer
**Edit thread**, **Delete thread**, **Edit reply**, and **Delete reply**.

Deleting a thread deletes its replies too. The UI requests confirmation before
any deletion.
