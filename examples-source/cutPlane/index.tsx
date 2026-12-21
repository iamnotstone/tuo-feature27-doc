import React from "react";
import { Document } from "@tuo/document";
import ReactDOM from "react-dom/client";
import TuoDocumentReact from "@tuo/document-visual-react";
import { Builder } from "@tuo/feature27";

const container = document.getElementById("root");
const root = ReactDOM.createRoot(container as HTMLElement);
const docBaseUrl = window.location.origin;

const docConfig = {
  logger: true,
  baseUrl: docBaseUrl,
  updater: undefined,
  viewDocument: {
    tuoVisualHighlight: "outline",
  },
};

const theDoc = new Document(docConfig);
theDoc.registeBuilder("CustomFeature2_7", Builder);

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
          y: 0,
          z: -1,
        },
        depth: 5,
        bottomType: 'Plane',
        loop: [
          {
            type: 'Side',
            
            topChamferType: 'Bevel',
            topChamferSize: 1,
            bottomChamferType: 'Round',
            bottomChamferSize: 1,
            origin: {
              x: 0,
              y: 0,
              z: 0,
            },
            normal: {
              x: 0,
              y: -1,
              z: 0
              //z: -0.5,
            }
          },
          {
            type: 'Angle',
            
            topChamferType: 'Round',
            topChamferSize: 0.5,
            
            bottomChamferType: 'Round',
            bottomChamferSize: 1,
            origin: {
              x: 18,
              y: 2,
              z: 0,
            },
            direction: {
              x: 0,
              y: 0,
              z: -1
              //z: -0.5,
            },
            radius: 2
          },
          {
            type: 'Side',
            /*
            topChamferType: 'Round',
            topChamferSize: 1,*/
            bottomChamferType: 'Round',
            bottomChamferSize: 1,
            origin: {
              x: 20,
              y: 0,
              z: 0,
            },
            normal: {
              x: 1,
              y: 0,
              z: 0,
            }
          },
          {
            type: 'Side',
            /*
            topChamferType: 'Round',
            topChamferSize: 1.2,
            bottomChamferType: 'Bevel',
            bottomChamferSize: 2,*/
            origin: {
              x: 0,
              y: 10,
              z: 0,
            },
            normal: {
              x: 0,
              y: 1,
              z: 0,
            }
          },
          {
            type: 'Side',
            /*
            topChamferType: 'Round',
            topChamferSize: 1,
            bottomChamferType: 'Bevel',
            bottomChamferSize: 1,*/
            origin: {
              x: -20,
              y: 0,
              z: 0,
            },
            normal: {
              x: -1,
              y: 0,
              z: 0,
            }
          }
        ],

        splitPlane: {
          origin: {
            x: 10,
            y: 0,
            z: 0
          },
          normal: {
            x: -1,
            y: 0,
            z: 0
          }
        }
      },
      material: {
        face: {
          depthTest: true,
          transparent: false,
          opacity: 0.45,
          color: 0x2080ff,
          flatShading: true,
          side: "front",
        },
        line: {
          depthTest: true,
          color: 0x000000,
          side: "double",
          renderOrder: 2,
        },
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

root.render(<TuoDocumentReact doc={theDoc} onFinish={onFinish} />);

