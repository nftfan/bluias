# Bluia Sisters newsletter signup

The homepage collects explicitly opted-in newsletter email addresses under `bluiaNewsletterSignupsV1` in the existing Firebase Realtime Database. Only a new validated record may be created; public reads, updates and deletions must be denied. The client checks that a newly generated record path is not publicly readable before storing an address.

## Deploy the rules

In Firebase Console, open the project's Realtime Database **Rules** and merge the `bluiaNewsletterSignupsV1` subtree from `bluia-newsletter.rules.json` into the existing rules. Do not replace unrelated rules. Firebase read and write permissions cascade from ancestors, so remove any broader public read or write grant that would cover this new collection and retain required grants for other paths individually. Validate the merged rules before publishing. The GitHub Pages deployment does not deploy Firebase rules automatically.

Retrieve signups through the authorized Firebase console/admin tools only. The site stores email, explicit consent, submission time and source; it does not send newsletters automatically. The new path is not intended for public reads.
