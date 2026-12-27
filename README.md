# PixelHang Apps · Beta 0.9.0-beta.1

Itong folder ang lahat ng kailangan para maging **downloadable app** ang PixelHang, parang Discord:

| Device | File na makukuha | Gawa sa |
|---|---|---|
| 🪟 Windows 10/11 | `PixelHang-Setup.exe` | Electron |
| 🍎 macOS | `PixelHang.dmg` | Electron |
| 🐧 Linux | `PixelHang.AppImage`, `PixelHang.deb` | Electron |
| 🤖 Android | `PixelHang.apk` | Capacitor |
| 📱 iPhone / iPad | "Add to Home Screen" (web app). Native app: kailangan ng Mac + Apple Developer | Capacitor |

```
PixelHang-Apps/
├─ app/                  ← ang PixelHang mismo (index.html + icons + sw.js). Ito lang ang ina-update mo.
├─ desktop/              ← PC app (Electron): window, tray, notifications, pixelhang:// links, auto-update
├─ mobile/               ← phone app (Capacitor): Android / iOS
└─ .github/workflows/    ← GitHub ang gagawa ng lahat ng installers para sa'yo (libre)
```

---

## 🚀 Pinakamadaling paraan: hayaan ang GitHub ang mag-build (walang kailangang i-install)

1. **Gumawa ng GitHub account** sa github.com, tapos **New repository** → pangalan: `pixelhang` → **Public** → Create.
2. **I-upload ang laman ng folder na ito.** Sa repo: **Add file → Upload files** → i-drag ang lahat (kasama ang `.github` folder) → **Commit changes**.
   > Kung hindi lumabas ang `.github` folder sa upload, gumawa ng file na ang pangalan ay `.github/workflows/build-apps.yml` (Add file → Create new file) at i-paste ang laman nito.
3. **I-set ang download links** sa `app/index.html`. Hanapin at palitan:
   ```js
   downloads: { github: 'Astrazenika/pixelhang' },
   ```
   Halimbawa: `downloads: { github: 'juandelacruz/pixelhang' },`
4. **Subukang mag-build:** **Actions** tab → **Build PixelHang apps** → **Run workflow**. Mga 10–15 minuto. Pagkatapos, buksan ang run → sa baba, sa **Artifacts**, nandoon ang `.exe`, `.dmg`, `.AppImage` at `.apk`.
5. **I-release ang Beta:** **Releases → Draft a new release** → tag: `v0.9.0-beta.1` → lagyan ng check ang **Set as a pre-release** → **Publish**. Kusang gagawin ng GitHub ang lahat ng installers at ilalagay ito sa Release. Gagana na rin ang mga **Download** button sa loob ng PixelHang (Settings → 📥 Get the App).
6. *(Optional)* **Web version:** Settings → **Pages** → Source: **GitHub Actions**. Ang `Publish web app` workflow ang maglalagay sa PixelHang sa `https://USERNAME.github.io/pixelhang/`. Ilagay ang address na ito sa `inviteBase` sa `app/index.html` para gumana ang invite links sa labas.

### Bagong version
Palitan ang `app/index.html`, taasan ang `"version"` sa `desktop/package.json` at `mobile/package.json` (halimbawa `0.9.0-beta.2`), tapos gumawa ng Release na may tag na `v0.9.0-beta.2`. Ang PC app ay **kusang mag-a-update** (tingnan sa tray → Check for updates).

---

## 🧪 Beta mode

Naka-on sa `app/index.html`:
```js
beta: { enabled: true, freeCosmetics: true, label: 'BETA', version: '0.9.0-beta.1', feedbackUrl: '' },
```
- **Libre halos lahat:** outfits, theme sets, effects, profile covers at room decor. Walang coins na nababawas at walang naisusulat sa wallet.
- **Pinaghihirapan pa rin:** Exclusive items at Season-pass rewards (para may silbi pa rin ang paglalaro).
- **Naka-label na BETA** sa app, may welcome message isang beses, at may **🐞 Send feedback** at **💡 Ideas** (Suggestion Box).
- **Sa official launch:** gawing `enabled: false`. Babalik ang mga presyo; mananatili sa players ang mga tunay nilang binili.
  > Paalala: sinasabi ng welcome message na *"progress or items may be reset"* sa official version. Kung wala kang balak mag-reset, baguhin mo ang linyang iyon.

## 💡 Suggestion Box at feedback
- **Community → 💡 Ideas:** puwedeng mag-post ng idea ang players at mag-upvote. Ikaw (Admin) ang nagse-set ng status: Under review / Planned / In progress / Done, at puwedeng maglagay ng "Team note".
- **Settings → Get the App → Send feedback:** pribadong bug report. Kapag naka-set ang GitHub repo, may "Open on GitHub" para maging Issue ito.
- Ngayon (sandbox), naka-save ito sa device lang. Sa **Firebase**, may `[FIREBASE]` notes sa code (`/suggestions`, `/feedback`) para makita mo ang lahat ng galing sa players.

---

## ⚠️ Mga babala na makikita ng players (normal ito sa beta)

| Saan | Ano ang lalabas | Paano mawawala |
|---|---|---|
| Windows | "Windows protected your PC" (SmartScreen) → **More info → Run anyway** | Code-signing certificate (`CSC_LINK`, `CSC_KEY_PASSWORD` secrets) |
| macOS | "can't be opened because it is from an unidentified developer" → right-click → **Open** | Apple Developer ID + notarization (`APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`) |
| Android | "Install unknown apps" → **Allow** | I-publish sa Google Play |

Android release signing: gumawa ng keystore, tapos idagdag sa repo **Settings → Secrets → Actions**:
`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Kapag wala ang mga ito, *debug APK* ang gagawin (pwede pa ring i-install, pang-testing).

## 🏪 Google Play / App Store (pagkatapos ng beta)
- Kailangan ng **privacy policy** page, age rating questionnaire, at screenshots.
- Dahil may chat at user content, hinahanap ng stores ang **Report** at **Block** (meron na ang PixelHang) at isang paraan para makontak kayo.
- **iPhone app:** kailangan ng Mac na may Xcode at **Apple Developer account ($99/taon)**:
  `cd mobile && npm install && npm run ios:init && npm run ios:open` → sa Xcode: Signing → Run / Archive.

---

## 💻 Kung gusto mong i-build sa sarili mong computer
Kailangan ng **Node.js 20+** (nodejs.org).

**PC app:**
```bash
cd desktop
npm install
npm start          # subukan ang app
npm run dist       # gagawa ng installer sa desktop/dist/
```

**Android app** (kailangan din ng **Android Studio**):
```bash
cd mobile
npm install
npm run android:init     # isang beses lang
npm run android:open     # bubuksan sa Android Studio → ▶ Run, o Build → Build APK
```
Kapag binago mo ang `app/index.html`: `npm run android:sync`.

---

## Ano ang meron sa apps
**PC (Windows / Mac / Linux)**
- Sariling window na may Discord-style na title bar (pangalan ng room mo nasa taas).
- **Tray icon:** kapag isinara mo ang window, tuloy pa rin sa background para maabot ka ng friends. Quit sa tray.
- **Desktop notifications** para sa DMs, mentions, invites at friend requests kapag nasa ibang window ka. Pag-click, dadalhin ka sa mismong lugar.
- **Unread badge** sa taskbar / dock at kumikislap ang taskbar kapag may bago.
- **`pixelhang://` invite links:** bubuksan ang app at diretso sa server.
- **Start with computer**, Keep running in tray at Check for updates (sa Settings → 📥 App Settings o sa tray).
- **Auto-update** mula sa GitHub Releases. Mag-a-update din ang beta testers sa mas bagong beta.
- Mic, camera at screen share ang tanging permissions; walang ibang access sa computer.

**Phone (Android / iOS)**
- Buong screen, may splash screen, at kulay ng status bar.
- **Back button:** isinasara muna ang bukas na window o drawer bago lumabas.
- Native notifications, **vibration** kapag pumipindot, at `pixelhang://` invite links.
- Mic at camera permissions para sa voice at video sa rooms.

## Mahalaga: backend
Ang apps ay **parehong PixelHang na nasa `app/`**, kaya **sandbox** pa rin: ang ibang players ay simulation sa bawat device. Para tunay na magkita-kita ang mga beta testers sa iisang mundo, kailangan ang **Firebase** backend. Nakamarka ang lahat ng lugar sa code ng `[FIREBASE]`.
