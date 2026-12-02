import React from 'react';
import {usePluginData} from '@docusaurus/useGlobalData';

export default function GraftVersion() {
  const data = usePluginData('graft-version-plugin') as {release: string | null} | undefined;

  if (!data?.release) {
    return <code>0.1.0</code>;
  }

  return <code>{data.release}</code>;
}
