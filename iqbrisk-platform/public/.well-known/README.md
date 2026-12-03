# Apple Pay Domain Association

To enable Apple Pay with Stripe on this domain:
1. Go to your Stripe Dashboard -> Settings -> Payment Methods -> Apple Pay.
2. Click "Add new domain" and enter your production domain (e.g., `iqbrisk.com`).
3. Download the `apple-developer-merchantid-domain-association` file provided by Stripe.
4. Place that file in this directory:
   `public/.well-known/apple-developer-merchantid-domain-association`
5. Click "Verify" in your Stripe Dashboard.
