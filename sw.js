/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "index.html",
    "revision": "7af7948d970eaab4b2a0118ff0b7bf15"
  }, {
    "url": "manifest.webmanifest",
    "revision": "5955582e374fbe6e6af2306d06f7cb12"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/vaultix_hero_shield_1796371997930-DOCbCW4k.jpg",
    "revision": null
  }, {
    "url": "assets/vaultix-logo.png",
    "revision": null
  }, {
    "url": "assets/index-D6FRfZ8Q.css",
    "revision": null
  }, {
    "url": "assets/index-COLVP93q.js",
    "revision": null
  }, {
    "url": "ads.txt",
    "revision": "ee5e695dd3103bf9c13d890089ce0a18"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "d3576cd12568d1520c57257bb052abd7"
  }, {
    "url": "pwa-192x192.png",
    "revision": "cc42708102a11db10b72b49af7583ffa"
  }, {
    "url": "pwa-512x512.png",
    "revision": "9637abb72f82af35745b5939ff818c7c"
  }, {
    "url": "pwa-maskable-192x192.png",
    "revision": "576306a8906768f08dad7b383d29777b"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "c565a0c1f2994bc0d1d140c6fd77bab4"
  }, {
    "url": "robots.txt",
    "revision": "9f140b92837c47ea5b5a0d88a98de388"
  }, {
    "url": "sitemap.xml",
    "revision": "89835b6067f73420e6602226268d9f52"
  }, {
    "url": ".well-known/security.txt",
    "revision": "cc486a13890ebe6c273a2b85f6ad9a1a"
  }, {
    "url": "manifest.webmanifest",
    "revision": "5955582e374fbe6e6af2306d06f7cb12"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("/index.html"), {
    denylist: [/^\/ads\.txt$/, /^\/robots\.txt$/, /^\/sitemap\.xml$/, /^\/\.well-known\//, /^\/vaultixscan-static\.zip$/, /^\/vaultixscan-source\.zip$/, /^\/vaultixscan-cloudflare\.zip$/, /^\/vaultixscan-github\.zip$/]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
