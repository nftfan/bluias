# Bluia Sisters newsletter signup

The homepage collects explicitly opted-in newsletter email addresses under `bluiaNewsletterSignupsV1` in the existing Firebase Realtime Database. Only a new validated record may be created; public reads, updates and deletions must be denied. The client directly appends a record with Firebase push and relies on the database rules for access control.

## Deploy the rules

In Firebase Console, open the project's Realtime Database **Rules** and merge the `bluiaNewsletterSignupsV1` subtree from `bluia-newsletter.rules.json` into the existing rules. Do not replace unrelated rules. Firebase read and write permissions cascade from ancestors, so remove any broader public read or write grant that would cover this new collection and retain required grants for other paths individually. Validate the merged rules before publishing. Without these restrictions, direct website submissions may be readable by the public; do not treat the collection as private until its deployed rules have been checked. The GitHub Pages deployment does not deploy Firebase rules automatically.

Retrieve signups through the authorized Firebase console/admin tools only. The site stores email, explicit consent, submission time and source; it does not send newsletters automatically. The new path is not intended for public reads.
