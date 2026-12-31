# thambarawila-presentation

The Thambarawila 2027 committee introduction. Open `index.html` through any web server.

## Changing the words live

Open the site with `?edit` in the address, press **Edit** (or E), click any words and type. The first change asks for the edit passcode.
Every open screen shows the change within about 10 seconds. "Original words on this page" puts the page back.

This needs two things in the Cloudflare Pages project:

1. a D1 database bound as `DB` (the table makes itself);
2. a secret called `EDIT_PASSCODE`. Use a long one, and never put it in this repository.

`functions/api/words.js` must be deployed with the site, from Git or with Wrangler. The dashboard's drag-and-drop upload leaves functions out.

Without these, the site still works: words come from `words.js`, and the editor saves a new `words.js` to put in the folder.
