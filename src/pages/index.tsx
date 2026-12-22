import React from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';

export default function Home(): React.ReactElement {
  return <Layout title="tuo-feature27" description="2.7D 特征建模与局部几何分析手册">
    <main style={{maxWidth: 960, margin: '0 auto', padding: '5rem 1rem'}}>
      <h1>tuo-feature27</h1>
      <p>面向三轴加工特征的 2.7D 建模与局部几何分析库。</p>
      <p>从平面和圆柱面侧壁开始，提供 Feature27 Builder、宏观容差和 Wall 截面分析。</p>
      <Link className="button button--primary" to="/docs/quick-start">开始使用</Link>
    </main>
  </Layout>;
}
