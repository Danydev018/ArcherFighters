const S = 11/6;
function sr(v) { return Math.round(v * S); }
function scR(r) { return {x:sr(r.x),y:sr(r.y),width:sr(r.width),height:sr(r.height)}; }
function scD(d) { return {...scR(d),id:d.id,type:d.type,hp:d.hp}; }
function scF(f) { return {x:sr(f.x),y:sr(f.y),width:sr(f.width),height:sr(f.height),dirX:f.dirX,dirY:f.dirY,strength:f.strength,zoneX:sr(f.zoneX),zoneY:sr(f.zoneY),zoneWidth:sr(f.zoneWidth),zoneHeight:sr(f.zoneHeight)}; }
function scL(l) { return {...l,ground:l.ground.map(scR),platforms:(l.platforms||[]).map(scR),player1:{x:sr(l.player1.x),y:sr(l.player1.y)},player2:{x:sr(l.player2.x),y:sr(l.player2.y)},destructibles:l.destructibles.map(scD),fans:(l.fans||[]).map(scF)}; }

const raw = [
  // Level 1: "Open Field" — fortress walls, wind, and heavy obstacles
  {id:1,name:"Open Field",
    ground:[{x:0,y:550,width:1200,height:50}],
    platforms:[
      {x:180,y:440,width:100,height:15},
      {x:450,y:380,width:120,height:15},
      {x:630,y:380,width:120,height:15},
      {x:920,y:440,width:100,height:15},
      {x:520,y:280,width:160,height:15},
    ],
    player1:{x:60,y:550},player2:{x:1140,y:550},
    destructibles:[
      // Center fortress
      {id:"o1",type:"box",x:550,y:510,width:40,height:40,hp:30},
      {id:"o2",type:"box",x:590,y:510,width:40,height:40,hp:30},
      {id:"o3",type:"box",x:550,y:470,width:40,height:40,hp:30},
      {id:"o4",type:"box",x:590,y:470,width:40,height:40,hp:30},
      {id:"o5",type:"box",x:550,y:430,width:40,height:40,hp:30},
      {id:"o6",type:"box",x:590,y:430,width:40,height:40,hp:30},
      // Left defense wall
      {id:"o7",type:"box",x:220,y:510,width:40,height:40,hp:30},
      {id:"o8",type:"box",x:220,y:470,width:40,height:40,hp:30},
      {id:"o9",type:"glass",x:265,y:430,width:8,height:120,hp:10},
      // Right defense wall
      {id:"o10",type:"box",x:940,y:510,width:40,height:40,hp:30},
      {id:"o11",type:"box",x:940,y:470,width:40,height:40,hp:30},
      {id:"o12",type:"glass",x:935,y:430,width:8,height:120,hp:10},
      // Glass barriers
      {id:"o13",type:"glass",x:380,y:420,width:8,height:130,hp:10},
      {id:"o14",type:"glass",x:810,y:420,width:8,height:130,hp:10},
      // Balloons
      {id:"o15",type:"balloon",x:150,y:280,width:25,height:30,hp:1},
      {id:"o16",type:"balloon",x:400,y:220,width:25,height:30,hp:1},
      {id:"o17",type:"balloon",x:600,y:200,width:25,height:30,hp:1},
      {id:"o18",type:"balloon",x:800,y:220,width:25,height:30,hp:1},
      {id:"o19",type:"balloon",x:1050,y:280,width:25,height:30,hp:1},
      // Extra boxes on platforms
      {id:"o20",type:"box",x:475,y:340,width:40,height:40,hp:30},
      {id:"o21",type:"box",x:685,y:340,width:40,height:40,hp:30},
    ],
    fans:[
      {x:480,y:520,width:60,height:30,dirX:0,dirY:-1,strength:300,zoneX:450,zoneY:300,zoneWidth:120,zoneHeight:220},
      {x:660,y:520,width:60,height:30,dirX:0,dirY:-1,strength:300,zoneX:630,zoneY:300,zoneWidth:120,zoneHeight:220},
    ]
  },
  {id:2,name:"The Wall",ground:[{x:0,y:550,width:1200,height:50}],platforms:[],player1:{x:60,y:550},player2:{x:1140,y:550},destructibles:[{id:"d1",type:"box",x:570,y:510,width:40,height:40,hp:30},{id:"d2",type:"box",x:570,y:470,width:40,height:40,hp:30},{id:"d3",type:"box",x:570,y:430,width:40,height:40,hp:30},{id:"d4",type:"box",x:570,y:390,width:40,height:40,hp:30},{id:"d5",type:"box",x:570,y:350,width:40,height:40,hp:30}],fans:[]},
  {id:3,name:"Glass House",ground:[{x:0,y:550,width:480,height:50},{x:720,y:550,width:480,height:50}],platforms:[{x:50,y:420,width:160,height:15},{x:350,y:350,width:120,height:15},{x:750,y:380,width:140,height:15},{x:1000,y:450,width:160,height:15}],player1:{x:80,y:420},player2:{x:1120,y:450},destructibles:[{id:"g1",type:"glass",x:300,y:460,width:8,height:90,hp:10},{id:"g2",type:"glass",x:510,y:350,width:8,height:100,hp:10},{id:"g3",type:"glass",x:800,y:400,width:8,height:80,hp:10},{id:"b1",type:"balloon",x:400,y:280,width:25,height:30,hp:1},{id:"b2",type:"balloon",x:600,y:250,width:25,height:30,hp:1},{id:"b3",type:"balloon",x:900,y:300,width:25,height:30,hp:1}],fans:[{x:570,y:490,width:60,height:30,dirX:0,dirY:-1,strength:350,zoneX:540,zoneY:280,zoneWidth:120,zoneHeight:210}]},
  {id:4,name:"Wind Tunnel",ground:[{x:0,y:550,width:350,height:50},{x:500,y:550,width:200,height:50},{x:850,y:550,width:350,height:50}],platforms:[{x:50,y:380,width:180,height:15},{x:550,y:430,width:100,height:15},{x:950,y:350,width:180,height:15}],player1:{x:80,y:380},player2:{x:1120,y:350},destructibles:[{id:"bx1",type:"box",x:280,y:510,width:40,height:40,hp:30},{id:"bx2",type:"box",x:860,y:510,width:40,height:40,hp:30},{id:"gl1",type:"glass",x:420,y:420,width:8,height:100,hp:10},{id:"gl2",type:"glass",x:770,y:380,width:8,height:120,hp:10},{id:"bl1",type:"balloon",x:580,y:300,width:25,height:30,hp:1}],fans:[{x:370,y:510,width:60,height:30,dirX:1,dirY:-0.5,strength:400,zoneX:340,zoneY:320,zoneWidth:120,zoneHeight:190},{x:770,y:510,width:60,height:30,dirX:-1,dirY:-0.3,strength:350,zoneX:740,zoneY:320,zoneWidth:120,zoneHeight:190}]},
  {id:5,name:"The Fortress",ground:[{x:0,y:550,width:1200,height:50}],platforms:[{x:30,y:430,width:160,height:15},{x:30,y:310,width:120,height:15},{x:250,y:480,width:100,height:15},{x:450,y:400,width:100,height:15},{x:650,y:400,width:100,height:15},{x:850,y:480,width:100,height:15},{x:1010,y:430,width:160,height:15},{x:1050,y:310,width:120,height:15}],player1:{x:50,y:310},player2:{x:1150,y:310},destructibles:[{id:"f1",type:"box",x:260,y:440,width:40,height:40,hp:30},{id:"f2",type:"box",x:300,y:440,width:40,height:40,hp:30},{id:"f3",type:"box",x:860,y:440,width:40,height:40,hp:30},{id:"f4",type:"box",x:900,y:440,width:40,height:40,hp:30},{id:"f5",type:"glass",x:450,y:320,width:8,height:80,hp:10},{id:"f6",type:"glass",x:742,y:320,width:8,height:80,hp:10},{id:"f7",type:"balloon",x:350,y:270,width:25,height:30,hp:1},{id:"f8",type:"balloon",x:550,y:250,width:25,height:30,hp:1},{id:"f9",type:"balloon",x:650,y:250,width:25,height:30,hp:1},{id:"f10",type:"balloon",x:850,y:270,width:25,height:30,hp:1}],fans:[{x:400,y:520,width:60,height:30,dirX:0.5,dirY:-1,strength:450,zoneX:370,zoneY:310,zoneWidth:120,zoneHeight:210},{x:740,y:520,width:60,height:30,dirX:-0.5,dirY:-1,strength:450,zoneX:710,zoneY:310,zoneWidth:120,zoneHeight:210}]},
];

const levels = raw.map(scL);
module.exports = { levels };
