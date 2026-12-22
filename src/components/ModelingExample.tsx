import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';

export default function ModelingExample({id}: {id: string}) {
  const url = useBaseUrl(`/examples/modeling/?case=${encodeURIComponent(id)}`);
  return <><p><a href={url} target="_blank" rel="noreferrer">在独立页面运行并查看完整源码</a></p>
    <iframe title="交互建模与参数对比" src={url} loading="lazy" style={{width: '100%', height: 1050, border: '1px solid #d8e0eb', borderRadius: 8}} />
  </>;
}
