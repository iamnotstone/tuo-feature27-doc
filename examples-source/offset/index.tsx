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

const shiftVec = (x: number, y: number, z: number, dx: number) => ({
  x: x + dx,
  y,
  z,
});

const makeBuildDescription = (originX: number, offset: number) => ({
  type: "CustomFeature2_7" as const,
  origin: shiftVec(0, 0, 0, originX),
  direction: {
    x: 0,
    y: 0,
    z: -1,
  },
  depth: 5,
  offset,
  bottomType: "Plane" as const,
  loop: [
    {
      type: "Side" as const,
      topChamferType: "Bevel" as const,
      topChamferSize: 1,
      bottomChamferType: "Round" as const,
      bottomChamferSize: 1,
      origin: shiftVec(0, 0, 0, originX),
      normal: {
        x: 0,
        y: -1,
        z: 0,
      },
    },
    {
      type: "Angle" as const,
      topChamferType: "Round" as const,
      topChamferSize: 0.5,
      bottomChamferType: "Round" as const,
      bottomChamferSize: 1,
      origin: shiftVec(18, 2, 0, originX),
      direction: {
        x: 0,
        y: 0,
        z: -1,
      },
      radius: 2,
    },
    {
      type: "Side" as const,
      bottomChamferType: "Round" as const,
      bottomChamferSize: 1,
      origin: shiftVec(20, 0, 0, originX),
      normal: {
        x: 1,
        y: 0,
        z: 0,
      },
    },
    {
      type: "Side" as const,
      origin: shiftVec(0, 10, 0, originX),
      normal: {
        x: 0,
        y: 1,
        z: 0,
      },
    },
    {
      type: "Side" as const,
      origin: shiftVec(-20, 0, 0, originX),
      normal: {
        x: -1,
        y: 0,
        z: 0,
      },
    },
  ],
});

function onFinish() {
  theDoc.callAfterComplete(async () => {
    // 实体A：无offset
    theDoc.addNode({
      build_description: makeBuildDescription(-30, 0),
      material: {
        face: {
          depthTest: true,
          transparent: true,
          opacity: 0.45,
          color: 0x2c7be5,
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

    // 实体B：offset=2
    theDoc.addNode({
      build_description: makeBuildDescription(30, 2),
      material: {
        face: {
          depthTest: true,
          transparent: true,
          opacity: 0.45,
          color: 0xe76f51,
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

