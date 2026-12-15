# Phone app shell

- The phone app is a WebView shell around the live web app; index.ts registers App.tsx as the entry and Quick view shows a note instead of the WebView. Why: the embedded browser only exists on a phone, and a missing entry file stops the preview build.
