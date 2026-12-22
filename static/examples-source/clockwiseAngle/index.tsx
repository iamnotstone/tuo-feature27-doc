import React from 'react';
import ReactDOM from 'react-dom/client';
import { Document } from '@tuo/document';
import TuoDocumentReact from '@tuo/document-visual-react';
import { Builder } from '@tuo/feature27';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root container');

const root = ReactDOM.createRoot(container);
const featureDocument = new Document({
  logger: true,
  baseUrl: window.location.origin,
  viewDocument: { tuoVisualHighlight: 'outline' },
});

featureDocument.registeBuilder('CustomFeature2_7', Builder);

// Extracted from helloworld's shapeConfig. The first Angle uses the default
// counter-clockwise winding; the following two use clockwise winding.
const clockwiseAngleFeature = {
  type: 'CustomFeature2_7' as const,
  origin: { x: 200, y: 100, z: 0 },
  direction: { x: 0, y: 0, z: -1 },
  depth: { value: 10 },
  bottomType: 'Plane' as const,
  loop: [
    {
      type: 'Side' as const,
      origin: { x: 200, y: 100, z: 0 },
      normal: { x: 0, y: -1, z: 0 },
    },
    {
      type: 'Angle' as const,
      origin: { x: 210, y: 105, z: 0 },
      direction: { x: 0, y: 0, z: -1 },
      radius: 6,
      clockwise: false,
    },
    {
      type: 'Angle' as const,
      origin: { x: 198, y: 112, z: 0 },
      direction: { x: 0, y: 0, z: -1 },
      radius: 10,
      clockwise: true,
    },
    {
      type: 'Angle' as const,
      origin: { x: 185, y: 105, z: 0 },
      direction: { x: 0, y: 0, z: -1 },
      radius: 8,
      clockwise: true,
    },
  ],
};

function onFinish() {
  featureDocument.callAfterComplete(async () => {
    featureDocument.addNode({
      build_description: clockwiseAngleFeature,
      material: {
        face: {
          depthTest: true,
          transparent: false,
          opacity: 0.4,
          color: 0xf00000,
          flatShading: true,
          side: 'front',
        },
        line: {
          depthTest: true,
          color: 0x000000,
          side: 'double',
          renderOrder: 2,
        },
      },
    });

    featureDocument.viewDocument.setCamera({
      type: 'Orthographic',
      options: { near: 0.1, far: 10000 },
    });
    featureDocument.viewDocument.setCameraControls({
      type: 'trackball',
      options: {
        zoomSpeed: 0.1,
        rotateSpeed: 2.5,
        enableDamping: false,
        minZoom: 0.1,
        maxZoom: 1000,
      },
    });
    featureDocument.viewDocument.fitScene(true, false, 10000);
    featureDocument.viewDocument.setViewPoint('Front');
    featureDocument.setOriginState();
  });

  return {};
}

root.render(<TuoDocumentReact doc={featureDocument} onFinish={onFinish} />);
