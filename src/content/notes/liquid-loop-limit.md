---
title: Why my Zoho Commerce section went blank
summary: Zoho stops a section after 1,000 Liquid loop passes, and nested loops get there quickly.
date: 2026-12-29
---

On a product page I looped over every variant, and inside that over every custom field, to find one link. It worked on small products. On products with many variants the whole section went blank.

The cause is a limit: Zoho Commerce stops a section after 1,000 Liquid loop passes. Nested loops multiply, so 50 variants with 20 fields each is already 1,000.

**The fix:** let the browser do the searching. The page already has the product data as JSON, so a few lines of JavaScript can find the link with no loop limit.

```js
const variants = window.product_data.variants;
const link = variants
  .flatMap((v) => v.custom_fields)
  .find((f) => f.api_name === 'cf_product_url')?.value;
```

**One catch:** a custom field that is hidden from the store isn't in `window.product_data`. "Show in store" has to be on for the script to see it.
