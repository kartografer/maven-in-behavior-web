# Content Management (CMS)

The site has a built-in editor at `/cms`, so approved editors can update content without a code change or deployment. Visitors to the public homepage never see the editing controls.

## Editing the website

1. Open `/cms` on the website and click **Edit website**.
2. Sign in with a Google account on the [editors list](#managing-editors).
3. Use the buttons next to the content you want to change, then click **Save changes**.
4. Click **Finish editing** to sign out.

Each save is published immediately; there is no draft or undo. Visitors see the change the next time they load the page.

| Area         | What can be edited                                                        |
| ------------ | ------------------------------------------------------------------------- |
| Introduction | Text                                                                      |
| Our approach | First paragraph                                                           |
| Services     | Add, edit or delete; name and description                                 |
| Staff        | Add, edit, delete or reorder; name, role/credentials, biography and photo |
| Insurance    | Introduction text; add, edit or delete insurance names                    |
| Contact      | Message, address and the email used by the **Get in touch** button        |

Headings, navigation, the footer and all other text are in [`src/app/app.component.html`](../src/app/app.component.html) and need a code change.

## Staff photos

- Use a portrait photo in a 5:7 shape, at least 618 × 864 px, showing head and shoulders on a plain background.
- Files must be JPEG, PNG or WebP, up to 5 MB.
- Photos in other shapes are cropped. Use the **Face position** sliders and the preview to keep the face in frame.
- Removing or replacing a photo only changes the profile. The uploaded file stays in Firebase Storage until someone deletes it there.

## Managing editors

Editors are managed in the Firebase console, under **Firestore Database**, in the `editors` collection:

- **Add:** create a document whose **Document ID** is the person's Google email in lowercase (for example `owner@example.com`). It needs no fields.
- **Remove:** delete that document. Their next save is rejected.

Accounts with the older `websiteEditor: true` custom claim can also edit. Deleting the document does not remove that claim.

## How content is stored

- Text and lists are in the Firestore document `website/content`. Uploaded photos are in Firebase Storage under `staff-photos/`.
- [`src/assets/website-content.json`](../src/assets/website-content.json) is the bundled copy. It shows first on page load and stays if Firestore has no content or can't be reached.
- The first save creates the Firestore document from the bundled copy. After that, changing the JSON file does not change what visitors see once Firestore loads.
- **Local development uses the live content.** Both environment files point to the same Firebase project, so saving at `http://localhost:4200/cms` changes the public website.

## First-time setup

1. In the Firebase console, enable **Authentication → Google** and add the site's domains to the authorized domains.
2. Enable Firestore and Storage.
3. Review [`firestore.rules`](../firestore.rules) and [`storage.rules`](../storage.rules), then deploy them. This replaces the project's current rules, so merge in any you need to keep:

   ```bash
   firebase deploy --only firestore:rules,storage --project <project-id>
   ```

   If the CLI asks to let Storage read Firestore, accept; the Storage rules check the editors list.

4. Add the first editor as described in [Managing editors](#managing-editors).

The GitHub Actions workflow deploys only the website. Repeat step 3 whenever either rules file changes.

## Sign-in problems

- **"Not on the website editor list":** check that the Document ID matches the Google email exactly, in lowercase.
- **"Editing is not authorized":** check that the account is still an editor and that the latest rules are deployed.
- **"Google sign-in must be enabled":** enable the Google provider in Firebase Authentication.
