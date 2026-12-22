'use strict';

const { handleGuard } = require('./guard');
const { handleCallback } = require('./callback');
const { handleLogout } = require('./logout');
const { handleToken, handleWhoami } = require('./whoami');
const { buildLoginUrl, safeReturnTo } = require('./urls');
const config = require('./config');

const ASSET_EXTENSIONS = /\.(css|js|wasm|cact|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|webp)$/i;

function isAsset(uri) {
  return uri.startsWith('/assets/') || ASSET_EXTENSIONS.test(uri);
}

function isPublicHomepage(uri) {
  return uri === '/' || uri === '/index.html';
}

// The Christmas checklist page and its recipe.json are open to anyone with the link.
function isPublicChristmas(uri) {
  return uri === '/christmas' || uri.startsWith('/christmas/');
}

function isPublicPath(uri) {
  return isPublicHomepage(uri) || uri === '/robots.txt' || isPublicChristmas(uri);
}

// The site is served from a private S3 bucket via CloudFront Origin Access
// Control using the S3 REST origin (not the S3 website endpoint), so S3 will
// NOT auto-resolve directory indexes. We must rewrite directory-style paths to
// the underlying index.html object that Hugo's pretty URLs produce:
//   /                → /index.html
//   /diary/          → /diary/index.html
//   /diary/foo/      → /diary/foo/index.html
//   /diary/foo       → /diary/foo/index.html   (no trailing slash, no extension)
// A path whose final segment already has a file extension (e.g. /index.html)
// is left untouched.
function rewriteToIndex(uri) {
  if (uri === '/') return '/index.html';
  if (uri.endsWith('/')) return `${uri}index.html`;
  const lastSegment = uri.slice(uri.lastIndexOf('/') + 1);
  if (!lastSegment.includes('.')) {
    return `${uri}/index.html`;
  }
  return uri;
}

exports.handler = async (event) => {
  const request = event.Records[0].cf.request;

  if (request.uri === '/callback') {
    return handleCallback(request);
  }

  if (request.uri === '/logout') {
    return handleLogout(request);
  }

  if (request.uri === '/login') {
    const returnTo = safeReturnTo(new URLSearchParams(request.querystring || '').get('returnTo'), '/diary/');
    return {
      status: '302',
      statusDescription: 'Found',
      headers: {
        location: [{ key: 'Location', value: buildLoginUrl(config, returnTo) }],
        'cache-control': [{ key: 'Cache-Control', value: 'no-store' }],
      },
    };
  }

  if (request.uri === '/whoami') {
    return handleWhoami(request);
  }

  if (request.uri === '/token') {
    return handleToken(request);
  }

  if (isPublicPath(request.uri)) {
    request.uri = rewriteToIndex(request.uri);
    return request;
  }

  if (isAsset(request.uri)) {
    return request; // bypass auth — assets must load on the error page too
  }

  const result = await handleGuard(request);

  // handleGuard returns the same request object when the JWT is valid; anything
  // else is a redirect/response we pass straight back. Only rewrite the origin
  // path for authenticated pass-through requests.
  if (result === request) {
    request.uri = rewriteToIndex(request.uri);
    return request;
  }

  return result;
};

exports._rewriteToIndex = rewriteToIndex;
exports._isAsset = isAsset;
exports._isPublicHomepage = isPublicHomepage;
exports._isPublicPath = isPublicPath;
