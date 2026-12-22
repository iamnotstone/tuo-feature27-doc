import React from "react";
import { Document } from "@tuo/document";
import ReactDOM from "react-dom/client";
import TuoDocumentReact from "@tuo/document-visual-react";
import {Builder} from "@tuo/feature27"


let container = document.getElementById("root");
const root = ReactDOM.createRoot(container);
const docBaseUrl = window.location.origin;

let docConfig = {
  logger: true,
  baseUrl: docBaseUrl,
  updater: undefined,
  viewDocument: {
    tuoVisualHighlight: "outline",
  },
};

const theDoc = new Document(docConfig);

theDoc.registeBuilder('CustomFeature2_7', Builder)


function onFinish() {
  theDoc.callAfterComplete(async () => {
    theDoc.addNode({
      build_description: {
        type: "CustomFeature2_7",
        origin: {
          x: 0,
          y: 0,
          z: 0,
        },
        direction: {
          x: 0,
          y: -1,
          z: 0,
        },
        depth: 10,
        bottomType: 'Plane',
        loop: [
          {
            topChamferType: 'Bevel',
            topChamferSize: 1,
            bottomChamferType: 'Round',
            bottomChamferSize: 1,
            type: 'Angle',
            angle: Math.PI / 10,
            radius: 20,
            origin: {
              x: -10,
              y: -6,
              z: 0,
            },
            direction: {
              x: 0,
              y: -1,
              z: 0
            }
          }
        ],
        innerLoops: [
          [
            {
              topChamferType: 'Bevel',
              topChamferSize: 1,
              bottomChamferType: 'Round',
              bottomChamferSize: 1,
              type: 'Angle',
              angle: Math.PI / 10,
              radius: 5,
              origin: {
                x: -10,
                y: -6,
                z: 0,
              },
              direction: {
                x: 0,
                y: -1,
                z: 0
              }
            }
          ]
        ]
      },
      material: {
        face: {
          depthTest: true,
          transparent: false,
          opacity: 0.45,
          color: 0x2080ff,
          flatShading: true,
          side: 'front'
        },
        line: {
          depthTest: true,
          color: 0x000000,
          side: 'double',
          renderOrder: 2
        },
        //这个属性能够控制此shape在渲染时材质是否无视深度渲染
      },
    });

    theDoc.viewDocument.setCamera({
      type: "Orthographic",
      options: {
        near: 0.1,
        far: 10000,
      },
    });

    theDoc.viewDocument.setCameraControls({
      type: "trackball",
      options: {
        zoomSpeed: 0.1,
        rotateSpeed: 2.5,
        enableDamping: false,
        minZoom: 0.1,
        maxZoom: 1000,
      },
    });

    theDoc.viewDocument.fitScene(true, false, 10000);
    theDoc.viewDocument.setViewPoint("Front");
    theDoc.setOriginState();
  });
}

root.render(
//  <React.StrictMode>
    <TuoDocumentReact doc={theDoc} onFinish={onFinish} />
//  </React.StrictMode>
);

