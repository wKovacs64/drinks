# Releasing

1. Create feature branches and open PRs to `main` using
   [conventional commit](https://www.conventionalcommits.org/) messages (`feat:`, `fix:`, etc.).
   Preserve this format in commits merged into `main` so release-please can classify changes.
2. release-please opens or updates the release PR with the changelog and version bump.
3. Merge the release PR when ready to release.

Keep commit bodies plain prose: repeating a conventional commit prefix in the body makes
release-please create a duplicate changelog entry.

A push to `main` skips checks and tests when CI already passed for the same commit, which is how
Renovate's branch automerges land. Dispatch the workflow manually to run them anyway.

A push to `main` deploys to the Fly dev app once checks and tests pass, unless its commit title
starts with `chore(main): release `, the title release-please gives its PRs. Keep that title when
merging a release PR: the release then deploys to production and purges the Fastly cache instead.

Both Fly apps run with `NODE_ENV=production`. `DEPLOYMENT_ENV=dev` identifies the hosting target;
it does not enable the local-development safeguards for ImageKit or Fastly. Each app needs its own
SQLite volume and database, and Fly secrets for the variables in `.env.example`.

Keep each app on one machine in one region until a SQLite replication strategy exists: a Fly volume
attaches to only one machine.
