import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';

export default function ValidationExample() {
  const url = useBaseUrl('/examples/validation/');
  return <><p><a href={url} target="_blank" rel="noreferrer">在独立页面检测参数、创建节点并验收全部正反例</a></p>
    <iframe title="独立参数检测与正反例验收" src={url} loading="lazy" style={{width: '100%', height: 1300, border: '1px solid #d8e0eb', borderRadius: 8}} />
  </>;
}
