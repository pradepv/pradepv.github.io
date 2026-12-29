---
title: Why my Zoho Commerce section went blank, and how I fixed it
summary: Zoho stops a section after 1,000 Liquid loop passes. Here is how to spot it and work around it.
date: 2026-12-29
---

I was building a product page on Zoho Commerce 3.0. The section worked well on small products. On products with many variants, the whole section was blank.

The cause was a limit: Zoho Commerce stops a section after 1,000 Liquid loop passes. My code was reaching it without looking like it did much work.

## What I was trying to do

Each product variant had a custom field holding a link. When a shopper picked a variant, the Buy Now button needed the link for that variant.

My first idea was to find it in Liquid. This is a simplified version:

```liquid
{% for variant in product.variants %}
  {% for field in variant.custom_fields %}
    {% if field.api_name == 'cf_product_url' %}
      {{ field.value }}
    {% endif %}
  {% endfor %}
{% endfor %}
```

It looks harmless, but the inner loop runs again for every variant, so the numbers multiply:

- 5 variants with 20 fields each is 100 passes. That works.
- 50 variants with 20 fields each is 1,000 passes. That reaches the limit.

This is why testing on one small product didn’t show the problem.

## The fix: let the browser do the searching

The Liquid limit doesn’t apply to JavaScript. So I used Liquid for one job only, which is putting the product data on the page:

```liquid
<script>
  window.product_data = {{ product | json }};
</script>
```

Many Zoho 3.0 themes already do this, so check yours before adding it again.

Then JavaScript finds the link for each variant:

```js
const links = {};

for (const variant of window.product_data.variants || []) {
  const field = (variant.custom_fields || []).find(
    (f) => f.api_name === 'cf_product_url'
  );
  links[variant.id] = field ? field.value : '';
}
```

When the shopper changes the variant, the button reads `links[variantId]`. There are no nested Liquid loops left, so products with many variants work too.

## One thing to check

If your field doesn’t appear in the data, open its settings in Zoho Commerce and look for “Show in store”. A field that is hidden from the store isn’t in `window.product_data`, so your script can’t see it.

Turning it on puts the value in the page, where anyone can read it. Never use this for private data such as cost prices.

## What I do now

- **Multiply before writing a nested loop.** Variants times fields gives you the number of passes.
- **Test with the biggest product in the store**, not the easiest one.
- **Use Liquid to print data and JavaScript to search through it.**

If a Zoho Commerce section is blank on some products and fine on others, count your loops first.

The full project behind this post is [on GitHub](https://github.com/pradepv/zoho-commerce-multistore-buynow).
