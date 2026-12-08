import React from 'react';
import {usePluginData} from '@docusaurus/useGlobalData';

type MavenVersionsData = {
  legacy: Record<string, string>;
  cloche: Record<string, string>;
};

export default function MavenVersion({
  mcVersion,
  artifact = 'auto',
}: {
  mcVersion: string;
  artifact?: 'auto' | 'cloche' | 'legacy';
}) {
  const data = usePluginData('maven-versions-plugin') as MavenVersionsData | undefined;
  const version =
    artifact === 'cloche'
      ? data?.cloche?.[mcVersion]
      : artifact === 'legacy'
        ? data?.legacy?.[mcVersion]
        : (data?.cloche?.[mcVersion] ?? data?.legacy?.[mcVersion]);

  if (!version) {
    return <code>not found</code>;
  }

  return <code>{version}</code>;
}
