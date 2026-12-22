import React from "react";
import { Document, types, utils } from "@tuo/document";
import ReactDOM from "react-dom/client";
import TuoDocumentReact from "@tuo/document-visual-react";
import { Vector3, SphereGeometry, MeshStandardMaterial, Mesh } from "three";
import {Builder} from "@tuo/feature27"


let container = document.getElementById("root");
const root = ReactDOM.createRoot(container);
const docBaseUrl = window.location.origin;

let docConfig = {
  logger: true,
  baseUrl: docBaseUrl,
  updater: undefined,
  /*viewDocument: {
    tuoVisualHighlight: "outline",
  },*/
};

const theDoc = new Document(docConfig);

let url = 'resources/F45-b.TuoVisual2'
let url1 = 'resources/HX26024-76mm.TuoVisual2'
theDoc.registeBuilder('CustomFeature2_7', Builder)
let blob = await fetch(url1).then(res => res.arrayBuffer())

await theDoc.loadTuoVisual2(blob)


let shapeConfig ={
  origin: {
    x: 45,
    y: 40,
    z: -0.5
  },
  /*xDirection: {
    x: 1,
    y: 0,
    z: 0
  },*/
  depth: {
    value: 13.5,
    upError: 0.1,
    downError: 0.1,
    precision: 1
  },
  direction: {
    x:0,
    y:0,
    z:-1
  },
  bottomType: 'Plane',
  loop: [
    {
      type: 'Side',
      origin: {
        x: 45,
        y: 40,
        z: -0.5
      },
      normal: {
        x:0,
        y:1,
        z:0
      },
      topChamferType: undefined, //无面部倒角
      bottomchamferType: undefined, //无底部倒角
      open: false, 
      slope: 0
    },
    {
      type: 'Side',
      origin: {
        x: 45,
        y: 40,
        z: -0.5
      },
      normal: {
        x: -1,
        y: 0, 
        z: 0
      },
      
    },
    {
      type: 'Side',
      origin: {
        x: 45,
        y:-40,
        z: -0.5
      },
      normal: {
        x: 0,
        y: -1, 
        z: 0
      }
    },
    {
      type: 'Side',
      origin: {
        x: 115,
        y: -40,
        z: -0.5
      },
      normal: {
        x: 1,
        y: 0, 
        z: 0
      }
    }
  ]
}


let nodes = [
  {
    "parent":"myUniqueId_31301",
    "options":{"type":"Feature"},
    "build_description":{
      "diameter":{
        "value":16,
        "upError":0.02,
        "downError":0.02,
        "precision":2
      },
      "depth":{
        "value":38,
        "upError":0.02,
        "downError":0.02,
        "precision":2
      },
      "coneAngle":{
        "value":0,
        "upError":0.02,
        "downError":0.02,
        "precision":2
      },
      "direction":{"x":0,"y":-1,"z":0},
      "origin":{"x":0,"y":225,"z":30},
      "screw":{"pitch":2,"lead":29,"smallDiameter":14},
      "bottomSize":4.0703277587890625,
      "loop":[{"type":"Angle","origin":{"x":0,"y":255,"z":30},"direction":{"x":0,"y":-1,"z":0},"radius":8}],
      "type":"CustomFeature2_7",
      "parasite":true
    },
    "material":{
      "face":{"depthTest":true,"transparent":false,"opacity":0.36,"color":16096779,"flatShading":true,"side":"front"},
      "line":{"depthTest":true,"color":1120295,"side":"front","renderOrder":2}
    }
  }
]



function onFinish() {
  theDoc.callAfterComplete(async () => {

    /*
    theDoc.addNode({
      parent: 'myUniqueId_1',
      options: {
        type: 'Feature'
      },
      build_description: {
        type: "CustomFeature2_7",
        parasite: true,
        ...shapeConfig
        //buildTopBottom: true   //指示是否创建顶面和底面
      },
      material: {
        face: {
          depthTest: true,
          transparent: false,
          opacity: 0.3,
          color: 0xf00000,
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
    });*/

    theDoc.dispatch({
      type: 'ADD_NODES',
      source: 'renderManufactureFeatureNodes',
      payload: { objects: [...nodes] }
    })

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

