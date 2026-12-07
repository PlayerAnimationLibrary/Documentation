const LEGACY_METADATA_URL =
  'https://repo.redlance.org/public/com/zigythebird/playeranim/PlayerAnimationLibCommon/maven-metadata.xml';
const CLOCHE_METADATA_URL =
  'https://repo.redlance.org/public/com/zigythebird/playeranim/PlayerAnimationLib/maven-metadata.xml';

function parseVersions(xml) {
  const versionRegex = /<version>([^<]+)<\/version>/g;
  const versions = [];
  let match;

  while ((match = versionRegex.exec(xml)) !== null) {
    versions.push(match[1]);
  }

  // Group by MC version and pick the last published (latest in XML order),
  // without letting +dev+ builds overwrite a non-dev release.
  const byMc = {};
  for (const version of versions) {
    const mcMatch = version.match(/\+mc\.?(.+)$/);
    if (!mcMatch) continue;
    const key = mcMatch[1];
    const isDev = version.includes('+dev+');
    if (isDev && byMc[key] && !byMc[key].includes('+dev+')) continue;
    byMc[key] = version;
  }

  return byMc;
}

async function fetchMetadata(url, label) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const xml = await response.text();
    return parseVersions(xml);
  } catch (error) {
    console.warn(`[maven-versions-plugin] Failed to fetch ${label} versions:`, error);
    return {};
  }
}

module.exports = function mavenVersionsPlugin() {
  return {
    name: 'maven-versions-plugin',

    async loadContent() {
      const [legacy, cloche] = await Promise.all([
        fetchMetadata(LEGACY_METADATA_URL, 'legacy'),
        fetchMetadata(CLOCHE_METADATA_URL, 'cloche'),
      ]);
      return {legacy, cloche};
    },

    async contentLoaded({content, actions}) {
      actions.setGlobalData(content);
    },
  };
};
