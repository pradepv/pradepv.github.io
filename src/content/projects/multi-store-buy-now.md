---
title: One catalogue, many storefronts, one checkout
summary: Keeps products in sync from one main Zoho Commerce store to several brand stores, and sends every Buy Now click to a single checkout.
tech: [Zoho Commerce 3.0, Deluge, Liquid, JavaScript]
repo: https://github.com/pradepv/zoho-commerce-multistore-buynow
order: 1
---

## The problem

A retailer runs one main store and several brand storefronts on Zoho Commerce. Each storefront is a separate Zoho organisation, so products, variants, images, documents and bundles had to be maintained in every store by hand. Each one would also have needed its own stock, payments and order handling.

The goal was to maintain the catalogue once, sell on every storefront, and check out in one place.

## How it works

**Sync.** A Deluge workflow on the main store copies a product to every storefront whose checkbox is ticked. That includes variants, custom fields, images, categories and tags. Products are matched by SKU, so saving again updates the product instead of creating a copy.

**Buy Now.** The button on a brand store reads a link stored on the product, follows the variant the shopper picked, and opens the main store with the quantity and add-ons in the link.

**Receiver.** A script on the main store reads that link, puts the items in a separate buy-now cart, and goes straight to checkout. The shopper's normal cart is left as it was.

## Decisions I made, and why

| Decision | Reason |
| --- | --- |
| Send the data in the URL hash | Zoho storefronts reject query parameters they don't recognise. The hash never reaches the server. |
| Match products by SKU | IDs are different in every organisation. The SKU is the same everywhere. |
| Use a separate cart for Buy Now | The shopper keeps whatever was already in their normal cart. |
| Never create a product when a search fails | A failed API page would otherwise create duplicates. |
| Keep the list of stores in one config block | Adding a storefront needs one line and one checkbox, with no logic changes. |

## What was harder than expected

Saving a bundle in Zoho Commerce doesn't trigger workflow rules, so bundles were never synced. I added a scheduled function that picks up recently edited bundles every 15 minutes.

Products with many variants also rendered as blank sections, because Zoho stops a section after 1,000 Liquid loop passes. I moved that lookup into JavaScript. I wrote about it in [this note](/notes/liquid-loop-limit/).

All client names, IDs and domains in the public code are placeholders.
