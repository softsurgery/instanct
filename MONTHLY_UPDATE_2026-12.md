# Monthly Product Update (November 28 – December 28, 2026)

Over the past month, we focused on strengthening security and access control, making notifications and mobile updates far more reliable, improving file and media management, and refining the everyday experience across both the mobile app and the web admin panel.

---

## Security & Access Control
- **Stricter Permissions Across the Platform**: Reviewed and tightened access rules across every feature area (accounts, roles, requests, chat, notifications, files, content, and reports) so users only see and modify what they are allowed to access.
- **Refined Roles & Granular Permissions**: Cleaned up outdated legacy permissions, introduced more specific admin permissions (such as approving/disapproving users, duplicating roles, and managing system storage or bug statuses), and configured standard permissions for regular users so they can seamlessly use their profile, requests, chat, notifications, and settings.
- **New Permission Evaluation Tool (Admin Panel)**: Added a dedicated **Permission Evaluation** tab under User Management, allowing administrators to test platform actions with sample data, customize test scenarios without redeploying, and run checks safely with automatic rollback so live data is never modified.
- **Smarter Device Recognition & Sign-In Security**: Upgraded device tracking to use reliable device identifiers instead of legacy addresses, preventing duplicate device entries and improving account security.
- **Stronger Session & Logout Handling**: Improved login verification and sign-out behavior on both web and mobile so sessions stay valid when active and cleanly disconnect on logout.

---

## Notifications & Real-Time Reliability
- **Unified Notifications Experience (Web & Mobile)**: Rebuilt the notification center with better grouping, filtering, and clearer sections, making it easier to stay on top of important updates.
- **Reliable Push & Badge Counts**: Improved push notification delivery, synced unread badge counts on login, and ensured badges and notifications clear cleanly upon logout.
- **More Resilient Real-Time Updates**: Strengthened live updates across chat, notifications, and map presence so connections recover automatically after brief network interruptions or server updates.

---

## Mobile App Enhancements
- **Over-the-Air (OTA) Updates & Version Checks**: Added self-hosted in-app updates and gentle "new version available" prompts so improvements and fixes can reach users faster without always waiting on app store downloads.
- **Biometric Authentication Support**: Added support for device biometric authentication to make unlocking and accessing the app smoother and more secure.
- **Full English & French Support**: Expanded and polished English and French localization across the app and authentication flows, including improved right-to-left (RTL) layout support.
- **Better Profile & Media Viewing**:
  - Added a responsive split-screen layout for profiles in landscape mode.
  - Kept the settings icon accessible even while the profile is still loading.
  - Introduced a smoother image viewer and photo carousel experience.
  - Refreshed the sign-in screen visuals and connection cards.
  - Added consistent haptic feedback and message-received audio cues in chat.
  - Updated the onboarding carousel for better responsiveness across screen sizes.

---

## Web Admin Panel & Content Management
- **New Storage Explorer**: Introduced an organized folder-based file manager to browse, organize, preview, and manage uploaded files and system resources.
- **Redesigned Login Screen**: Refreshed the web authentication screen with a cleaner layout and full English and French support.
- **Expanded User Management**: Added user-level configuration views inside User Management and simplified the account navigation menu.
- **Cleaner Navigation & Smoother Updates**: Added dynamic page titles and automatic handling for app updates in the browser so users no longer run into stale-page errors after a new release.

---

## Reliability & Operations
- **Zero-Downtime Updates**: Prepared production deployments so new versions can roll out smoothly without interrupting active users, including graceful shutdowns for live connections and improved service health monitoring.
- **Automated Quality Checks**: Added comprehensive end-to-end access-control and notification verification suites to catch issues before releases reach users.
