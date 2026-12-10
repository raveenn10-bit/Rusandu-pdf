# Rusandu Label Studio

Offline-first, client-side A4 product-label PDF generator. Six original product templates (80g: 12 labels; 200g: 6 labels). No database, login, analytics, or saved batch information.

## Setup
Upload the prepared `assets/` directory and PNG icons from the supplied project ZIP to the repository root, alongside the application files. Serve via HTTPS (GitHub Pages, Cloudflare Pages, or another static host) or localhost (`python -m http.server 8080`). The first online visit caches the app and template files. Wait for **Offline ready** before disconnecting. Alternatively, use the application's **Load template files** setup control to cache the supplied prepared template assets on a device. This caches static artwork only, not entered dates or prices.

On iOS: Safari > Share > Add to Home Screen. Android/Desktop: browser menu > Install app. Enter actual manufacture date, validated expiry date, and price; download or open the PDF and print at 100% actual size. The expiry shortcuts are convenience controls, not a shelf-life recommendation.
