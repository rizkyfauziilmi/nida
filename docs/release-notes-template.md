# Nida Release Notes Template

Use this template for each GitHub Release. Replace the placeholders, remove
sections that have no user-relevant changes, and keep the notes focused on what
users gain or need to know.

```markdown
# Nida vX.Y.Z

A short, plain-language summary of the release.

## Added

- Describe a new user-visible feature and how it helps.

## Changed

- Describe a relevant behavior or experience change.

## Fixed

- Describe a user-visible bug fix and its effect.

## Upgrade notes

- List required migration, compatibility, or setup steps. Remove this section
  when no action is needed.

## Verification

- List only platforms and workflows that were actually tested, with concise
  results. Remove this section if there is no confirmed verification to report.
```

## Writing rules

- Use plain language and concise bullets. Explain the user-visible effect, not
  implementation details.
- Include only changes present in the release. Omit internal-only work unless
  it affects setup, security, compatibility, or upgrade behavior.
- Keep the **Added**, **Changed**, and **Fixed** sections only when they contain
  relevant items; do not leave example or empty bullets in published notes.
- Include upgrade steps only when users must do something. State clearly when a
  change affects compatibility or existing data.
- Report testing only when it is confirmed. Do not imply every platform was
  tested because CI produced an artifact.
- Verify the version, feature descriptions, fixes, and testing claims against
  the exact release contents and confirmed test results before publishing.
