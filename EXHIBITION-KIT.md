# KISAAN SHIELD — Exhibition Access & Demo Guide

> **Connecting Farmers. Empowering Agriculture.**

This guide is the quick-start sheet for judges, visitors and team members. It links the live platform, connected marketplace, system architecture and source code.

## 1. One-link exhibition access

**Exhibition Access Hub:** https://kisaan-shield.vercel.app/exhibition

Open the access hub on a phone or laptop. Each QR card opens its destination. For a printed poster, create/print a QR code whose destination is the Exhibition Access Hub URL above.

| Destination | URL | What to show |
|---|---|---|
| KISAAN SHIELD | https://kisaan-shield.vercel.app/ | Main farmer platform |
| KISAAN BAZAAR | https://kisaan-shield-hulj.vercel.app/ | Separate connected marketplace |
| System Architecture | https://kisaan-shield.vercel.app/architecture | Platform, services and IoT data flow |
| GitHub Repository | https://github.com/Xtremerpie/KISAAN-SHIELD | Source code and project documentation |

The Bazaar destination is also configurable in the main Vercel project's `VITE_KISAAN_BAZAAR_URL` environment variable. If the Bazaar domain changes, update that variable and redeploy the main Vercel project.

## 2. Suggested 4–6 minute demonstration

1. **Start with the problem (30–45 sec):** explain the need for accessible, multilingual agricultural information and connected farmer services.
2. **Main platform (60–90 sec):** show the home dashboard, language selection and farmer-friendly navigation.
3. **Farmer tools (60–90 sec):** demonstrate Crop Knowledge, Mandi Connect, Kisaan AI and Field Monitor.
4. **Marketplace (45–60 sec):** open KISAAN BAZAAR and show the buyer/farmer journey. Clearly label any demonstration orders or sample listings.
5. **Technology (45–60 sec):** show the Architecture page and explain the flow from user interface to backend/data services and optional field hardware.
6. **Code and documentation (30 sec):** open the GitHub repository and this guide.

## 3. Phone access and installation

- **QR access:** open the phone camera, point it at the printed QR code, then tap the displayed link.
- **No installation required:** both platforms are web apps and can be demonstrated in a browser.
- **PWA:** where the browser offers an Install or Add to Home Screen option, visitors can use it to create an app-like shortcut. Availability varies by browser and device.
- **Windows:** use the browser's Install app option if it is offered. This is a browser-installed web app, not a standalone Windows `.exe`.

## 4. Hardware and demo honesty

The Field Monitor includes a clearly labelled sensor demonstration mode. Do not describe simulated readings as live hardware readings. Only claim a sensor is connected when the physical sensor is powered, sending data and its live reading is visible in the dashboard.

## 5. Before visitors arrive

- Test all four destination links and QR codes on a second phone.
- Keep a laptop charger and a phone hotspot available as backup.
- Open the main platform, Bazaar and Architecture page in separate browser tabs.
- Use a clearly identified demo account or demo data; do not display private farmer information.
- Keep API keys, passwords, Supabase service-role credentials and other secrets out of QR codes, screenshots, printed material and public repository files.

## 6. Local development (Windows PowerShell)

From the repository root:

```powershell
cd kisaan-shield
npm install
npm run typecheck
npm run build
npm run dev
```

For a production-like local preview after building:

```powershell
npm run preview
```

The main app is a React + TypeScript + Vite project. KISAAN BAZAAR is a separate Next.js app in `kisaan-bazaar/` and is deployed as a separate Vercel project.

## 7. Important delivery status

The QR access hub is a web page. This repository guide does **not** claim that a standalone Android APK or Windows EXE has been packaged. A browser-installable PWA shortcut is different from a signed APK or native Windows installer. If native packages are required later, they must be built, tested and distributed as separate release artifacts.
