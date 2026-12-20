# ADCnode Website

Multi-page commercial website for **ADCnode** (`adcnode.com`) — ready-made IoT, embedded systems, electrical, and school mini project kits.

## Folder Structure

```
adcnode/
├── index.html          # Home page (hero, category links, how it works)
├── projects.html       # Project catalog with category filters & UPI QR modal
├── what-you-get.html   # Kit contents, order process, and general UPI payment
├── about.html          # Founder bio and story behind the ADCnode name
├── contact.html        # Contact details and WhatsApp/email inquiry form
├── manage.html         # Visual no-code project & store settings editor
├── css/styles.css      # Deep forest teal, white, and mint emerald design system
├── js/
│   ├── app.js          # Catalog filtering, dynamic UPI modal, contact form
│   └── qrcode.js       # Offline ISO-18004 UPI QR SVG generator
├── data/
│   ├── catalog.js      # All project categories, names, descriptions, and prices
│   └── config.js       # Phone/WhatsApp number, UPI ID, Razorpay link, photo path
└── assets/             # Put your founder photo (founder.jpg) and kit images here
```

## How to Edit Projects & Prices Without Coding

1. Open `manage.html` in your browser.
2. Add, edit, or remove projects, and update your WhatsApp number, UPI ID, or Razorpay link.
3. Click **View Website** to preview changes immediately.
4. Click **Download catalog.js** and **Download config.js**, then replace the files in `data/` before uploading your site.

## Adding Your Photo & Kit Images

- Put your photo at `assets/founder.jpg` and set `founderPhoto: "assets/founder.jpg"` in `data/config.js` (or via `manage.html`).
- For project cards, place optimized images in `assets/projects/` and set each project's `image` path in `manage.html`.

## Deploying to `adcnode.com` with Free SSL

Because this site uses pure static HTML/CSS/JS with zero build tools, it loads fast and can be hosted free with automatic SSL on:

- **Cloudflare Pages**: Drag and drop the `adcnode/` folder, then add `adcnode.com` under Custom Domains.
- **Netlify**: Drag and drop the `adcnode/` folder in Netlify Drop, then connect `adcnode.com` in Domain Management.
- **GitHub Pages / Vercel**: Push the `adcnode/` folder and point `adcnode.com` DNS (`A` / `CNAME` records) as prompted.
