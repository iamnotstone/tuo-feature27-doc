import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  manual: [
    {type: 'category', label: '基本概念', items: ['concepts/overview', 'concepts/data-model', 'data-model']},
    {type: 'category', label: '快速开始', items: ['quick-start']},
    {type: 'category', label: '功能模块', items: [
      'feature-modules/modeling', 'feature-modules/validation', 'feature-modules/analysis', 'feature-modules/visualization', 'limitations',
    ]},
    {type: 'category', label: '典型用例', items: ['use-cases/validation', ...[
      'planes', 'origin', 'directions', 'cylinders', 'slot', 'islands',
      'side-angle', 'angle-side', 'angle-angle', 'four-hits', 'mixed-arcs',
      'bevel', 'round', 'offset', 'arc-offset', 'bottom', 'split', 'parasite',
      'mesh-tolerance', 'sampling-compat', 'tolerance-levels', 'near-hit',
      'intersection-tolerance', 'analysis', 'legacy', 'composite',
    ].map(id => `use-cases/modeling/${id}`)]},
    {type: 'category', label: '接口参考', items: ['api/reference', 'data-types']},
  ],
};

export default sidebars;
