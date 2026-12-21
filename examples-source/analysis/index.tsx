import React from "react";
import { Document, types, utils } from "@tuo/document";
import ReactDOM from "react-dom/client";
import TuoDocumentReact from "@tuo/document-visual-react";
import { Vector3, SphereGeometry, MeshStandardMaterial, Mesh } from "three";
import {
  Builder,
  analyzeWallSection,
  WallSectionAnalysisOptions,
} from "@tuo/feature27"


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



let shapeConfig ={
  origin: {
    x: 200,
    y: 100,
    z: 0
  },
  xDirection: {
    x: 1,
    y: 0,
    z: 0
  },
  depth: {
    value: 10,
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
        x: 200,
        y: 100,
        z: 0
      },
      normal: {
        x:0,
        y:-1,
        z:0
      },
      topChamferType: undefined, //无面部倒角
      bottomchamferType: undefined, //无底部倒角
      open: false, 
      slope: 0
    },
    {
      type: 'Angle',
      origin: {
        x: 210,
        y:105,
        z: 0
      },
      direction: {
        x: 0,
        y: 0, 
        z: -1
      },
      radius: 6
    },
    {
      type: 'Angle',
      origin: {
        x: 200,
        y:110,
        z: 0
      },
      direction: {
        x: 0,
        y: 0, 
        z: -1
      },
      radius: 10
    },
    {
      type: 'Angle',
      origin: {
        x: 190,
        y:105,
        z: 0
      },
      direction: {
        x: 0,
        y: 0, 
        z: -1
      },
      radius: 5
    }
  ]
}



let shapeConfig2 ={
        "parasite": false,
        "origin": {
            "x": 395.06585693359375,
            "y": -104.04524993896487,
            "z": -156.5792236328125
        },
        "direction": {
            "x": 0,
            "y": 0,
            "z": -1
        },
        "depth": 5,
        "loop": [
            {
                "type": "Side",
                "origin": {
                    "x": 447.06585693359375,
                    "y": -104.04524993896486,
                    "z": -156.5792236328125
                },
                "normal": {
                    //"x": -1,
                    "x": 1,
                    "y": -2.4492937051703357e-16,
                    "z": 0
                }
            },
            {
                "type": "Angle",
                "origin": {
                    "x": 444.66168212890625,
                    "y": -95.4494094848633,
                    "z": -156.5792236328125
                },
                "direction": {
                    "x": 0,
                    "y": 0,
                    "z": -1
                },
                "radius": 3.5
            },
            {
                "type": "Side",
                "origin": {
                    "x": 395.06585693359375,
                    "y": -93.04524993896487,
                    "z": -156.5792236328125
                },
                "normal": {
                    "x": -2.4492937051703357e-16,
                    "y": 1,
                    "z": 0
                }
            },
            {
                "type": "Angle",
                "origin": {
                    "x": 345.4700012207031,
                    "y": -95.44940948486325,
                    "z": -156.5792236328125
                },
                "direction": {
                    "x": 0,
                    "y": 0,
                    "z": -1
                },
                "radius": 3.5
            },
            {
                "type": "Side",
                "origin": {
                    "x": 343.06585693359375,
                    "y": -104.04524993896489,
                    "z": -156.5792236328125
                },
                "normal": {
                    //"x": 1,
                    "x": -1,
                    "y": 2.4492937051703357e-16,
                    "z": 0
                }
            },
            {
                "type": "Angle",
                "origin": {
                    "x": 345.4700012207031,
                    "y": -112.64109039306638,
                    "z": -156.5792236328125
                },
                "direction": {
                    "x": 0,
                    "y": 0,
                    "z": -1
                },
                "radius": 3.5
            },
            {
                "type": "Side",
                "origin": {
                    "x": 395.06585693359375,
                    "y": -115.04524993896487,
                    "z": -156.5792236328125
                },
                "normal": {
                    "x": 2.4492937051703357e-16,
                    "y": -1,
                    "z": 0
                }
            },
            {
                "type": "Angle",
                "origin": {
                    "x": 444.66168212890625,
                    "y": -112.64109039306642,
                    "z": -156.5792236328125
                },
                "direction": {
                    "x": 0,
                    "y": 0,
                    "z": -1
                },
                "radius": 3.5
            }
        ],
        "innerLoops": [],
        "offset": 0,
        "bottomType": "Blind"
    }





function onFinish() {
  theDoc.callAfterComplete(async () => {

    let nodeId = theDoc.addNode({
      build_description: {
        type: "CustomFeature2_7",
        //...shapeConfig2
        ...shapeConfig
        //buildTopBottom: true   //指示是否创建顶面和底面
      },
      material: {
        face: {
          depthTest: true,
          transparent: true,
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
    });

    console.log("nodeId", nodeId)
    let obj = theDoc.viewDocument.viewObjects.get(nodeId)
    console.log("obj", obj)
    let feature = obj.userData.object
    console.log("feature", feature)
    let targetWall = feature.outer.walls[1]

    const section = analyzeWallSection(targetWall, {
      distance: 2,
      offset: 0,
      tolerance: {
        intersectionDistanceTolerance: 1e-8,
        slicerNearIntersectionTolerance: 1,
      },
    });

    const polyline = section?.toPolyline({ chordTolerance: 0.1 })
    console.log("section", section)
    // tuo-document 的 Path 使用 [x, y, z] 数组描述 Polyline，
    // PathWorker 会把相邻点展开成 LineSegments 进行绘制。
    if (polyline && polyline.points.length >= 2) {
      const pathData = polyline.points.map((point) => [point.x, point.y, point.z])

      theDoc.addNode({
        build_description: {
          type: "Path",
          path: [
            {
              curveType: "Polyline",
              color: 0x00ff00,
              dashed: false,
              data: pathData,
            },
          ],
        }
      });
    } else {
      console.warn("analyzeWallSection did not return a drawable polyline")
    }



    /*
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
            
            topChamferType: 'Round',
            topChamferSize: 1,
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
            
            topChamferType: 'Round',
            topChamferSize: 1.2,
            bottomChamferType: 'Bevel',
            bottomChamferSize: 2,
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
            
            topChamferType: 'Round',
            topChamferSize: 1,
            bottomChamferType: 'Bevel',
            bottomChamferSize: 1,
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

        //solidFaceColor: 0xff0000,  //配置实体面为红色
        //emptyFaceColor: 0x00ff00,  //配置空心面为绿色
        //buildTopBottom: true   //指示是否创建顶面和底面
      },
      material: {
        face: {
          depthTest: true,
          transparent: true,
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

