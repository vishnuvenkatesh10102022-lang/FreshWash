# Android Setup & Cloud APK Build Guide (No PC / Android Studio Needed)

## Option A — Build Directly in GitHub Codespaces (One Command)

1. Upload `fresh-wash-android-project.zip` into your GitHub Codespace workspace (drag and drop into the Explorer sidebar).
2. Open the **Codespace Terminal** and run:

```bash
unzip -o fresh-wash-android-project.zip
cd fresh-wash-android-project/02_Development
chmod +x build-apk.sh
bash build-apk.sh
```

3. Wait for the build to finish (first run downloads Android SDK 34 + Gradle dependencies, typically 3–6 minutes).
4. Once complete, your compiled APK with the **Fresh Wash** logo is ready at:

```text
fresh-wash-android-project/05_Android_Builds/fresh-wash-debug.apk
```

5. Right-click `fresh-wash-debug.apk` in the Codespaces Explorer sidebar and click **Download** to transfer it to your Android phone and install it.

## Option B — Automatic Build via GitHub Actions

1. Push the unzipped project folder to a GitHub repository (make sure `.github/workflows/android-build.yml` is at the root of the repo).
2. Open the **Actions** tab on GitHub.
3. Click **Build Android Debug APK (Fresh Wash)** → **Run workflow**.
4. When the green checkmark appears, download the **`fresh-wash-debug-apk`** artifact zip, unzip it, and install `fresh-wash-debug.apk` on your phone.

## Supabase Database Setup (Optional Cloud Sync)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the scripts in `03_Database/` in order:
   1. `01_schema.sql`
   2. `02_rls_policies.sql`
   3. `03_seed_demo_data.sql`

## Logo Verification Checklist
The `build-apk.sh` script guarantees your uploaded **Fresh Wash** logo replaces the default Capacitor icon by:
- Copying true PNG icons into `mipmap-mdpi`, `mipmap-hdpi`, `mipmap-xhdpi`, `mipmap-xxhdpi`, and `mipmap-xxxhdpi` (`ic_launcher.png`, `ic_launcher_round.png`, `ic_launcher_foreground.png`).
- Setting `values/ic_launcher_background.xml` to `#016aea` to match the logo background seamlessly.
- Updating `mipmap-anydpi-v26/ic_launcher.xml` and `ic_launcher_round.xml` and removing any default Capacitor vector foreground XMLs.
- Copying Fresh Wash splash images into all `drawable*/splash.png` folders.
