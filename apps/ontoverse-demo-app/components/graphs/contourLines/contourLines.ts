import { contourDensity, geoPath, map, range } from 'd3';
import { SVGGraphBGGroupSelection } from '@/model/store/svgElemsStore';
import { createGradientColorArray } from '@/lib/utils/colorUtils';
import { BBox } from '@/components/graphs/hierarchy/utils/zoomUtils';
import config from '@/lib/config';

export interface Point {
  x: number;
  y: number;
  z: number;
  r:number,
  isTopic?: boolean;
}

const getCirclesBoundingBox = (nodes:(Point)[]):BBox => {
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
  const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
  return distance <= radius;
}

const populateNeighborsWithinRadius = (centerPoints:Point[], bBox:BBox, pxStep:number=1): Point[] => {
  const resultPoints:Point[] = [];

  centerPoints.forEach(({x:centerX, y:centerY, r}) => {
    for (let y = bBox.y0; y <= bBox.y1; y+=pxStep) {
      for (let x = bBox.x0; x <= bBox.x1; x+=pxStep) {
        if (isPointWithinCircle(x, y, centerX, centerY, r)) {
          resultPoints.push({x, y, z:1, isTopic:false, r:0});
        }
      }
    }
  });
  return resultPoints
}

const bandwidth =  config.contourLines.contouringBandwidth;
const thresholds = config.contourLines.contouringThresholds;

const strokeColor = (d:unknown, i:number) => 'grey';
const strokeWidth = (d:unknown, i:number) => i % 5 === 0 ? 0.1 : 0;
const displayContour = (d:unknown, i:number) => i % 2 === 0 ? 'unset' : 'none';

export function renderContoursByDencity(
  points:Point[],
  svgContainer:SVGGraphBGGroupSelection,
  x:number,
  y:number,
  width:number,
  height:number,
) {
  const topics = points.filter(p => p.isTopic);
  const wholeNumTopicCirclesBBox: BBox = getCirclesBoundingBox(topics);
  const topicPoints:Point[] = populateNeighborsWithinRadius(topics, wholeNumTopicCirclesBBox, config.contourLines.populateNeighborsStep );

  const allPoints = [
    ...points,
    ...points,
    ...points,
    ...points,
    ...points,
    ...topicPoints,
  ];

  const color = [
    '#4c796e',
    '#365828',
    ...createGradientColorArray(config.contourLines.CONTOURS_KEY_GRADIENT_COLORS, thresholds)]

  const cFill = (_:unknown,i:number):string => color[i];
  const X = map(allPoints, ({x}) => x);
  const Y = map(allPoints, ({y}) => y);
  const I = range(allPoints.length);

  const contours = contourDensity<number>()
      .x(i => X[i])
      .y(i => Y[i])
      .size([width, height])
      .bandwidth(bandwidth)
      .thresholds(thresholds)
    (I);
    svgContainer.append('g')
        .attr('transform', d => `translate(${x},${y})`)
        .attr('stroke-linejoin', 'round')
        .attr('fill', 'none')
        .attr('stroke', strokeColor)
        .attr('stroke-width', strokeWidth)
      .selectAll('path')
      .data(contours)
      .join('path')
        .attr('fill',  cFill)
        .attr('stroke', strokeColor)
        .attr('stroke-width', (d, i) => strokeWidth(d.value, i))
        .attr('display', (d, i) => displayContour(d.value, i))
        .attr('d', geoPath());

}
