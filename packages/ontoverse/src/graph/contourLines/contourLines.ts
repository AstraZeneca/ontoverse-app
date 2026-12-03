import { contourDensity, extent, geoPath, map, range } from 'd3';
import { SVGGraphBGGroupSelection } from '@/model/store/svgElemsStore';
import { createGradientColorArray } from '@/lib/utils/colorUtils';
import { BBox } from '@/components/graphs/hierarchy/utils/zoomUtils';
import { GRAPH_CONFIG } from '@/components/graphs/GraphConfig';

export interface Point {
  x: number;
  y: number;
  z: number;
  r:number,
  isTopic?: boolean;
}

const getCirclesBoundingBox = (nodes:(Point)[]):BBox => {
  //Determine Bounding Box
  return nodes.reduce((acc, p) => {
    (p.x-p.r < acc.x0) && (acc.x0 = p.x-p.r);
    (p.y-p.r < acc.y0) && (acc.y0 = p.y-p.r);
    (p.x+p.r > acc.x1) && (acc.x1 = p.x+p.r);
    (p.y+p.r > acc.y1) && (acc.y1 = p.y+p.r);
    acc.width = acc.x1 - acc.x0;
    acc.height = acc.y1 - acc.y0;
    return acc;
  }, {x0:nodes[0].x, y0:nodes[0].y, x1:nodes[0].x, y1:nodes[0].y, width:0, height:0} as BBox);
}

const  isPointWithinCircle = (x: number, y: number, centerX: number, centerY: number, radius: number): boolean => {
  // Calculate the distance using the Pythagorean theorem
  const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
  return distance <= radius;
}

const populateNeighborsWithinRadius = (centerPoints:Point[], bBox:BBox, pxStep:number=1): Point[] => {
  const resultPoints:Point[] = [];
  
  centerPoints.forEach(({x:centerX, y:centerY, r}) => {
    // Populate the neighbor points within the circle radius
    for (let y = bBox.y0; y <= bBox.y1; y+=pxStep) {
      for (let x = bBox.x0; x <= bBox.x1; x+=pxStep) {
        // Check if the current cell is within the circle radius
        if (isPointWithinCircle(x, y, centerX, centerY, r)) {
          resultPoints.push({x, y, z:1, isTopic:false, r:0});
        }
      }
    }
  });
//console.log('populateNeighborsWithinRadius > resultPoints.length', resultPoints.length,'centerPoints.length', centerPoints.length);
  return resultPoints
}

// Compute values
const strokeColor = (d:unknown, i:number) => 'grey';//i % 5 ? 'none': 'grey';// stroke color (either a constant or a function of the density)
const strokeWidth = (d:unknown, i:number) => i % 5 === 0 ? 0.1 : 0; // stroke width as a function of the density
const displayContour = (d:unknown, i:number) => i % 2 === 0 ? 'unset' : 'none'; 

export function renderContoursByDencity(
  points:Point[],
  svgContainer:SVGGraphBGGroupSelection,
  x:number,
  y:number,
) {
  const bandwidth = GRAPH_CONFIG.contouringBandwidth; // the bandwidth for contouring (in pixels)
  const thresholds = GRAPH_CONFIG.contouringThresholds; // requested number of contours

  const topics = points.filter(p => p.isTopic);
  const wholeNumTopicCirclesBBox: BBox = getCirclesBoundingBox(topics);
  const topicPoints:Point[] = populateNeighborsWithinRadius(topics, wholeNumTopicCirclesBBox, GRAPH_CONFIG.populateNeighborsStep );

  const allPoints = [
  
    ...points,
    ...points,
    ...points,
    ...points,
    ...points,
    ...topicPoints,
  ];

  const color = [ 
    // '#115c79',
    // '#32748e',
    '#4c796e',
    '#365828',
    ...createGradientColorArray(GRAPH_CONFIG.CONTOURS_KEY_GRADIENT_COLORS, thresholds)]
  // color['#115c79','#879662','#99a46f','#aab17c','#bcbf89','#bcbf89','#c1c38d','#c7c791','#cccc94','#d2d098','#d7d49c','#d7d49c','#dcd094','#e1cc8c','#e6c885','#eac37d','#efbf75','#f4bb6d','#f4bb6d','#f0b96f','#ecb771','#e8b574','#e4b376','#e0b178','#e0b178','#d8ad7c','#d0a981','#c8a685','#c0a28a','#b89e8e','#b89e8e','#bca394','#bfa899','#c3ad9f','#c7b1a4','#cab6aa','#cebbaf','#cebbaf','#d2c1b6','#d6c7bd','#dbccc3','#dfd2ca','#e3d8d1','#e3d8d1','#eee7e2','#f9f5f2']

  // contourDensity only pads its grid by ~3 bandwidths around [0, size], so the grid
  // has to start at the outermost points or the contours get clipped there.
  const [minX, maxX] = extent(allPoints, ({x}) => x) as [number, number];
  const [minY, maxY] = extent(allPoints, ({y}) => y) as [number, number];

  const cFill = (_:unknown,i:number):string => color[i];
  const X = map(allPoints, ({x}) => x - minX);
  const Y = map(allPoints, ({y}) => y - minY);
  const I = range(allPoints.length);



//console.log('renderContoursByDencity',{points:allPoints, svgContainer, x, y, width, height});
//console.log('color >>',color);
  
  const contours = contourDensity<number>()
      .x(i => X[i])
      .y(i => Y[i])
      .size([maxX - minX, maxY - minY])
      .bandwidth(bandwidth)
      .thresholds(thresholds)
    (I);
  //console.log('contours',contours);
    svgContainer.append('g')
        .attr('transform', d => `translate(${x + minX},${y + minY})`)
        .attr('stroke-linejoin', 'round')
        .attr('fill', 'none')
        .attr('stroke', strokeColor)
        .attr('stroke-width', strokeWidth)
      .selectAll('path')
      .data(contours)
      .join('path')
        .attr('fill',  cFill)//i%CONTOUR_COLORS.bg.length))
        .attr('stroke', strokeColor)
        .attr('stroke-width', (d, i) => strokeWidth(d.value, i))
        .attr('display', (d, i) => displayContour(d.value, i))
        .attr('d', geoPath());
    
}
