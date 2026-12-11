import { useEffect } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Language, Product } from '../types.ts';

interface SeoManagerProps {
  lang: Language;
  products: Product[];
}

export function SeoManager({ lang, products }: SeoManagerProps) {
  useEffect(() => {
    const t = TRANSLATIONS[lang];
    document.documentElement.lang = lang;
    document.title = t.seoTitle;

    const updateMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) {
        el.setAttribute('content', content);
      }
    };

    updateMeta('meta[name="description"]', t.seoDescription);
    updateMeta('meta[property="og:title"]', t.seoTitle);
    updateMeta('meta[property="og:description"]', t.seoDescription);
    updateMeta('meta[name="twitter:title"]', t.seoTitle);
    updateMeta('meta[name="twitter:description"]', t.seoDescription);

    // Inject canonical link dynamically
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', window.location.origin + window.location.pathname);

    // Inject Schema.org ItemList JSON-LD for catalog products
    const scriptId = 'maltibazar-catalog-jsonld';
    let ldScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = scriptId;
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }

    const itemListSchema = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Maltibazar Dry Foods Catalog',
      itemListElement: products.slice(0, 8).map((p, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Product',
          name: p.name[lang],
          description: p.shortDesc[lang],
          brand: { '@type': 'Brand', name: 'Maltibazar' },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'BDT',
            price: p.variants[0].priceBdt,
            availability: 'https://schema.org/InStock',
          },
        },
      })),
    };

    ldScript.textContent = JSON.stringify(itemListSchema);
  }, [lang, products]);

  return null;
}
