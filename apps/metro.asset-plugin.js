function rewriteHttpServerLocation(asset) {
  if (!asset || typeof asset.httpServerLocation !== "string") {
    return asset
  }

  if (!asset.httpServerLocation.includes("/assets/node_modules/")) {
    return asset
  }

  return {
    ...asset,
    httpServerLocation: asset.httpServerLocation.replace(
      "/assets/node_modules/",
      "/assets/vendor/",
    ),
  }
}

module.exports = rewriteHttpServerLocation
