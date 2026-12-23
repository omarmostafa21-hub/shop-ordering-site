# Shop Ordering Site (demo build)

![The shop catalogue on a phone](docs/shots/1-catalogue.png)

An Arabic RTL ordering website for a small shop: a static front end plus a Google Apps Script backend that emails every order to the shop owner. No framework, no build step, no database.

This is a sanitized demo build of a client project. The phone number, address, email, deployment URL and logo are placeholders, and the prices are sample data. The production build and its full backend stay in a private repo.

## Screens

| Catalogue | Product | Cart | Admin |
| --- | --- | --- | --- |
| ![Catalogue](docs/shots/1-catalogue.png) | ![Product](docs/shots/2-product.png) | ![Cart](docs/shots/3-cart.png) | ![Admin](docs/shots/4-admin.png) |

Phone width, from the running page. The admin shot is the password gate; the panel behind it needs the backend.

## What it does

- Catalogue grouped by category, with sizes, specs and prices
- Cart with quantities, kept in `localStorage`
- One order form (name, phone, address, note) that posts to the backend; the owner gets an email with an order number and a printable invoice link, and the customer gets a WhatsApp copy button
- Customer reviews with star ratings, loaded from the backend
- Policies page (returns, warranty, shipping, privacy) served from the backend, so the owner edits text without a deploy
- Password-protected admin panel for prices, products, policies and reviews
- SEO basics: `sitemap.xml`, `robots.txt`, JSON-LD `Store` schema, link preview tags
- Falls back to a local product list when the backend is unreachable, so the page never renders empty

## Architecture

| Part | Tech |
| --- | --- |
| Front end | Static HTML, CSS and JavaScript. Arabic RTL, no dependencies |
| Hosting | Any static host. Deployed here on Cloudflare Pages |
| Backend | Google Apps Script Web App: receives orders, sends the email, serves products, policies and reviews |
| Storage | Apps Script Script Properties (products, policies, reviews, admin password hash) |
| Admin auth | Password hashed with PBKDF2-SHA256 and a per-project salt in Script Properties, never in the repo |

The front end talks to one URL, `ORDER_ENDPOINT` at the top of `js/site.js`:

- `POST` with a JSON body (`Content-Type: text/plain` to avoid a CORS preflight Apps Script will not answer) to place an order
- `GET ?action=products`, `?action=policies`, `?action=reviews` to read content
- `POST` with admin actions for the admin panel

## Running it locally

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/`. Without a configured endpoint the catalogue renders from `js/products.js`, the cart and the form work, and sending an order reports that the endpoint is not set.

## Wiring up a backend

1. Create an Apps Script project and paste `apps-script/Code.gs` into `Code.gs`.
2. Set `OWNER_EMAIL` at the top to the address that should receive orders.
3. Deploy as a Web app: execute as yourself, access "Anyone".
4. Copy the deployment URL into `ORDER_ENDPOINT` in `js/site.js`.
5. Deploy this folder to any static host.

`apps-script/Code.gs` here covers the order endpoint. The products, policies, reviews and admin actions in the production backend are not included in this demo.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Shop page: catalogue, cart, order form, reviews, location |
| `product.html` | Single product: size, specs, quantity, add to cart |
| `cart.html` | Cart and checkout |
| `policies.html` | Returns, warranty, shipping and privacy |
| `admin/index.html` | Admin panel behind the password gate |
| `css/style.css` | All styling |
| `js/products.js` | Fallback catalogue (sample prices) |
| `js/site.js` | Site logic: catalogue, cart, order, reviews, rendering |
| `apps-script/Code.gs` | Order endpoint (Apps Script) |

## Notes

- Prices in this build are sample values, not a price list.
- The order form posts plain JSON as text, which is what makes it work from a static page without a proxy.
