# Submitting Kloak Android to F-Droid

Official F-Droid (`f-droid.org`) builds apps strictly from source on F-Droid build servers rather than accepting pre-built `.apk` uploads.

## Ready in This Repository
- Root FOSS MIT `LICENSE`
- Fastlane store metadata under `fastlane/metadata/android/en-US/` (`title.txt`, `short_description.txt`, `full_description.txt`, `changelogs/1.txt`, and 512x512 `images/icon.png`)
- Non-proprietary Gradle build config (`dependenciesInfo` disabled; zero Google Play Services / proprietary blobs; `./gradlew testDebugUnitTest assembleRelease` verified)
- Prepared F-Droid recipe at `packages/android-app/fdroid/com.kloak.mobile.yml`

## Steps to Submit to `gitlab.com/fdroid/fdroiddata`
1. Ensure tag `v1.2.2` exists on GitHub (`git tag -a v1.2.2 -m "Release v1.2.2" && git push origin v1.2.2` — already tagged cleanly!).
2. Fork [`https://gitlab.com/fdroid/fdroiddata`](https://gitlab.com/fdroid/fdroiddata) on GitLab and clone your fork.
3. Copy `packages/android-app/fdroid/com.kloak.mobile.yml` into `metadata/com.kloak.mobile.yml` inside your `fdroiddata` fork.
4. Run F-Droid validation inside the `fdroiddata` repo:
   ```bash
   fdroid lint com.kloak.mobile
   fdroid readmeta
   fdroid build -v -l com.kloak.mobile
   ```
5. Commit `metadata/com.kloak.mobile.yml`, push a branch (e.g. `add-com.kloak.mobile`), and open a Merge Request against `fdroid/fdroiddata`.
