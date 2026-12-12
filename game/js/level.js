'use strict';
// Maze in the spirit of .bmq maps: walls '#', floor '.',
// GlowBoxes 'o', PowerGum 'O', items 'i' (cycled), teleport pair
// '1'/'2', hut 'h' (Grumblo respawn), winning post 'W',
// player start 'P', Grumblo spawns 's'.
const MAZE = [
  '############################',
  '#o....o....#.......#.......#',
  '#.####.###.#.#####.#.#####.#',
  '#.#i#..#...#.#...#.#.#...#.#',
  '#.#.##.#.###.#.#.#.#.#.###.#',
  '#o#..#.#.....#.#.#...#...o.#',
  '##.#.#.#####.#.#.#####.###.#',
  '#..#.#.#...#.#.#.#...#.#...#',
  '#.##.#.#.#.#.#.#.#.#.#.#.#.#',
  '#....#...#.#...#...#...#...#',
  '####.#####.#####.#####.###.#',
  '#..o.#.........#.........o.#',
  '#.#.#.##.###.#####.###.##.#',
  '#.#....#...#.....#...#....#',
  '#.######.#.#.###.#.#.####.#',
  '#.#....#.#.#.#...#.#.#..#.#',
  '#.#.##.#.#.#.#.###.#.#.##.#',
  '#...#..#...#...#...#...#..#',
  '#.###.######.#.#.#####.##.#',
  '#.#...#....#.#.#.#.....#..#',
  '#.#.#.#.##.#.#.#.#.###.##.#',
  '#...#...#..#...#...#......#',
  '#.##########.#####.#######',
  '#.........s#...O...#......#',
  '############1#####2########',
];
// ensure rectangular
const W = Math.max(...MAZE.map(r => r.length)), H = MAZE.length;
for (let i = 0; i < MAZE.length; i++) MAZE[i] = MAZE[i].padEnd(W, '#').slice(0, W);
// Auto-populate: fill open cells with GlowBoxes, guarantee specials.
const SPECIAL = new Set(['#','o','O','i','s','h','W','P','1','2']);
const isWall = (x,y)=>x<0||y<0||x>=W||y>=H||MAZE[y][x]==='#';
const floorCells=[];
for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(MAZE[y][x]!== '#')floorCells.push([x,y]);
const set=(x,y,c)=>{MAZE[y]=MAZE[y].slice(0,x)+c+MAZE[y].slice(x+1);};
// guarantee player start, winning post, hut, grumblo spawns
const has=(c)=>MAZE.some(r=>r.includes(c));
if(!has('P')){const[y,x]=floorCells[0]?[floorCells[0][1],floorCells[0][0]]:[1,1];set(x,y,'P');}
if(!has('W')){ // farthest floor from P
  let px,py;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(MAZE[y][x]==='P'){px=x;py=y;}
  let best=null,bd=-1;for(const[x,y]of floorCells){const d=Math.abs(x-px)+Math.abs(y-py);if(d>bd){bd=d;best=[x,y];}}
  set(best[0],best[1],'W');}
if(!has('h')){ // dead-end: floor cell with 3 walls
  for(const[x,y]of floorCells){let w=0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(isWall(x+dx,y+dy))w++;
    if(w>=3){set(x,y,'h');break;}}}
if(!has('h')){const[x,y]=floorCells[floorCells.length>>1];set(x,y,'h');}
// grumblo spawns: spread floor cells far from P
{let px,py;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(MAZE[y][x]==='P'){px=x;py=y;}
 const cand=floorCells.filter(([x,y])=>MAZE[y][x]==='.')
   .sort((a,b)=>(Math.abs(b[0]-px)+Math.abs(b[1]-py))-(Math.abs(a[0]-px)+Math.abs(a[1]-py)));
 for(let i=0;i<Math.min(4,cand.length);i+=Math.max(1,(cand.length/4)|0))set(cand[i][0],cand[i][1],'s');}
// fill remaining open floor with GlowBoxes (sparse corridors stay open)
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=MAZE[y][x];
  if(c==='.')MAZE[y]=MAZE[y].slice(0,x)+'o'+MAZE[y].slice(x+1);}
const TILE = 28;
if (typeof module !== 'undefined') module.exports = { MAZE, W, H, TILE };
else window.LEVEL = { MAZE, W, H, TILE };
