import { useEffect } from "react";
import { getStoreSettings, type TrackingIntegrations } from "../data/storeSettings";
import { extractGa4MeasurementId, extractGtmContainerId, extractMetaContent } from "../lib/trackingIds";

// Injects the real third-party tracking/verification snippets for whichever
// integrations the admin has configured (Settings > Traffic Analytics >
// Integrations). Each one only goes into the page once its ID is actually
// set, and every tag is marked with a data-integration id so re-renders
// (or a settings change) replace it in place instead of duplicating it.
// Mounted once near the app root, outside the Router.

function upsertScript(id: string, build: () => HTMLScriptElement) {
  document.querySelectorAll(`script[data-integration="${id}"]`).forEach((n) => n.remove());
  const script = build();
  script.setAttribute("data-integration", id);
  document.head.appendChild(script);
}

function upsertMeta(id: string, name: string, content: string) {
  document.querySelectorAll(`meta[data-integration="${id}"]`).forEach((n) => n.remove());
  const meta = document.createElement("meta");
  meta.setAttribute("name", name);
  meta.setAttribute("content", content);
  meta.setAttribute("data-integration", id);
  document.head.appendChild(meta);
}

function upsertNoscript(id: string, html: string) {
  document.querySelectorAll(`noscript[data-integration="${id}"]`).forEach((n) => n.remove());
  const el = document.createElement("noscript");
  el.setAttribute("data-integration", id);
  el.innerHTML = html;
  document.body.appendChild(el);
}

function removeIntegration(id: string) {
  document
    .querySelectorAll(`[data-integration="${id}"]`)
    .forEach((n) => n.remove());
}

function applyIntegrations(integrations: TrackingIntegrations) {
  // Google Analytics 4 — extract the real "G-..." ID even if the admin
  // pasted a whole snippet (or accidentally a GTM container's code) into
  // this field, so a bad paste never produces a broken gtag.js src.
  const gaId = extractGa4MeasurementId(integrations.gaMeasurementId);
  if (gaId) {
    upsertScript("ga4-loader", () => {
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      return s;
    });
    upsertScript("ga4-init", () => {
      const s = document.createElement("script");
      s.text = `window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());\ngtag('config', '${gaId}');`;
      return s;
    });
  } else {
    removeIntegration("ga4-loader");
    removeIntegration("ga4-init");
  }

  // Google Tag Manager — same defensive extraction as GA4 above.
  const gtmId = extractGtmContainerId(integrations.gtmContainerId);
  if (gtmId) {
    upsertScript("gtm-init", () => {
      const s = document.createElement("script");
      s.text = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`;
      return s;
    });
    upsertNoscript(
      "gtm-noscript",
      `<iframe src="https://www.googletagmanager.com/ns.html?id=${gtmId}" height="0" width="0" style="display:none;visibility:hidden"></iframe>`
    );
  } else {
    removeIntegration("gtm-init");
    removeIntegration("gtm-noscript");
  }

  // Google Search Console (HTML tag verification method) — tolerate a full
  // pasted <meta ... content="..."> tag, not just the bare value.
  const gscContent = extractMetaContent(integrations.searchConsoleVerification);
  if (gscContent) {
    upsertMeta("gsc-verify", "google-site-verification", gscContent);
  } else {
    removeIntegration("gsc-verify");
  }

  // Bing Webmaster Tools verification — same tolerance.
  const bingContent = extractMetaContent(integrations.bingVerificationCode);
  if (bingContent) {
    upsertMeta("bing-verify", "msvalidate.01", bingContent);
  } else {
    removeIntegration("bing-verify");
  }

  // Microsoft Clarity (free session recordings + heatmaps)
  if (integrations.clarityProjectId) {
    const clarityId = integrations.clarityProjectId.trim();
    upsertScript("clarity-init", () => {
      const s = document.createElement("script");
      s.text = `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "${clarityId}");`;
      return s;
    });
  } else {
    removeIntegration("clarity-init");
  }

  // Meta (Facebook/Instagram) Pixel
  if (integrations.metaPixelId) {
    const pixelId = integrations.metaPixelId.trim();
    upsertScript("meta-pixel-init", () => {
      const s = document.createElement("script");
      s.text = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window, document,'script','https://connect.facebook.net/en_US/fbevents.js');\nfbq('init', '${pixelId}');\nfbq('track', 'PageView');`;
      return s;
    });
    upsertNoscript(
      "meta-pixel-noscript",
      `<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1" />`
    );
  } else {
    removeIntegration("meta-pixel-init");
    removeIntegration("meta-pixel-noscript");
  }

  // TikTok Pixel
  if (integrations.tiktokPixelId) {
    const ttId = integrations.tiktokPixelId.trim();
    upsertScript("tiktok-pixel-init", () => {
      const s = document.createElement("script");
      s.text = `!function (w, d, t) {w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};\nttq.load('${ttId}');\nttq.page();}(window, document, 'ttq');`;
      return s;
    });
  } else {
    removeIntegration("tiktok-pixel-init");
  }

  // Pinterest Tag
  if (integrations.pinterestTagId) {
    const pinId = integrations.pinterestTagId.trim();
    upsertScript("pinterest-tag-init", () => {
      const s = document.createElement("script");
      s.text = `!function(e){if(!window.pintrk){window.pintrk=function(){window.pintrk.queue.push(Array.prototype.slice.call(arguments))};var n=window.pintrk;n.queue=[],n.version="3.0";var t=document.createElement("script");t.async=!0,t.src=e;var r=document.getElementsByTagName("script")[0];r.parentNode.insertBefore(t,r)}}("https://s.pinimg.com/ct/core.js");\npintrk('load', '${pinId}');\npintrk('page');`;
      return s;
    });
    upsertNoscript(
      "pinterest-tag-noscript",
      `<img height="1" width="1" style="display:none" alt="" src="https://ct.pinterest.com/v3/?tid=${pinId}&event=init&noscript=1" />`
    );
  } else {
    removeIntegration("pinterest-tag-init");
    removeIntegration("pinterest-tag-noscript");
  }
}

const TrackingScripts: React.FC = () => {
  useEffect(() => {
    applyIntegrations(getStoreSettings().integrations || {});

    const handleUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      applyIntegrations(detail?.integrations || getStoreSettings().integrations || {});
    };
    window.addEventListener("store_settings_updated", handleUpdate);
    return () => window.removeEventListener("store_settings_updated", handleUpdate);
  }, []);

  return null;
};

export default TrackingScripts;
