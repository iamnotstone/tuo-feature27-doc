import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
  title: 'tuo-feature27',
  favicon: 'img/favicon.ico',
  tagline: '面向三轴加工特征的 2.7D 建模与局部几何分析',
  url: 'https://iamnotstone.github.io',
  baseUrl: process.env.DOCUSAURUS_BASE_URL || '/tuo-feature27-doc/',
  organizationName: 'iamnotstone',
  projectName: 'tuo-feature27-doc',
  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'throw',
  i18n: { defaultLocale: 'zh-Hans', locales: ['zh-Hans'] },
  presets: [['classic', {
    docs: { sidebarPath: './sidebars.ts', routeBasePath: 'docs', showLastUpdateTime: true },
    blog: false,
    theme: { customCss: './src/css/custom.css' },
  } satisfies Preset.Options]],
  themeConfig: {
    colorMode: { respectPrefersColorScheme: true },
  navbar: { title: 'tuo-feature27', logo: {alt: 'tuo-feature27', src: 'img/topological-core-frontend.png'}, items: [{ to: '/docs/intro', label: '手册', position: 'left' }] },
    footer: { style: 'dark', copyright: `Copyright © ${new Date().getFullYear()} tuo-feature27` },
    prism: { theme: prismThemes.github, darkTheme: prismThemes.dracula },
  } satisfies Preset.ThemeConfig,
};

export default config;
