# Security policy

## Supported versions

The latest release on the `main` branch is supported. There are no maintained older branches.

## Reporting a vulnerability

Do not open a public issue for a security problem. Use GitHub's private reporting form:

https://github.com/UmarKhan19/better-youtube/security/advisories/new

Include:

- the browser and version
- the extension version from the popup footer
- what an attacker could do
- steps to reproduce, or a small proof of concept

I aim to acknowledge a report within 7 days. If the issue is valid, I will fix it, release a patch, and credit you unless you ask to stay anonymous.

If you cannot use GitHub's private form, email khanumar0108@gmail.com.

## Scope

Better YouTube runs content scripts on `https://*.youtube.com/*` and asks for the `storage` permission. It makes no network requests and has no background page.

In scope:

- a way for a web page to read or change extension settings
- a way to run code outside the extension's own files
- a permission or manifest change that exposes more than `storage`
- a supply chain problem in the dev dependencies or the release ZIP

Out of scope:

- vulnerabilities in YouTube, Chrome, Firefox, or Zen
- issues that need an already compromised browser profile or a malicious extension
- missing security headers on YouTube itself

## Release checks

Before a release, I run the tests, `npm run lint`, and build the ZIP with `npm run build`. Release assets are attached to the GitHub release.
