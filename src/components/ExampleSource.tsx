import React, {useEffect, useState} from 'react';

export default function ExampleSource({source, label = '展开查看完整源码'}: {source: string; label?: string}) {
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch(source).then((response) => response.ok ? response.text() : Promise.reject(response.status))
      .then(setCode).catch(() => setError(true));
  }, [source]);
  return <details className="example-source"><summary>{label}</summary>
    {error ? <p>源码文件暂时无法加载，请直接查看仓库中的 examples/demos 源文件。</p> :
      <pre><code>{code ?? '正在加载源码…'}</code></pre>}
  </details>;
}
