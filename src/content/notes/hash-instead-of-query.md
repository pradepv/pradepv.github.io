---
title: Passing data between two stores with the URL hash
summary: "Zoho storefronts reject query parameters they don't know, so I put the data after the # instead."
date: 2026-12-29
---

I needed a button on one store to open a product on another store and pass the quantity along. The obvious way is a query parameter such as `?qty=2`, but Zoho storefronts reject query parameters they don't recognise.

The part of a URL after `#` is different. The browser keeps it and never sends it to the server, so there is nothing to reject. JavaScript on the page can still read it.

```js
// Store A builds the link
location.href = productUrl + '#ap_buynow=1&qty=2';

// Store B reads it
const data = new URLSearchParams(location.hash.slice(1));
const qty = Number(data.get('qty')) || 1;
```

**Remember:** anyone can edit a URL. Check every value you read from it, and never pass a price this way. My receiver limits the quantity to between 1 and 999.
